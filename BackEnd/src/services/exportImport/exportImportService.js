import { stringify } from 'csv-stringify/sync';
import { parse } from 'csv-parse/sync';
import Transaction from '../../models/Transaction.js';
import Account from '../../models/Account.js';
import Category from '../../models/Category.js';
import { InvariantError } from '../../exceptions/index.js';

const ALLOWED_TYPES = ['income', 'expense', 'transfer'];

const CSV_COLUMNS = [
  'date',
  'type',
  'amount',
  'account',
  'destination_account',
  'admin_fee',
  'category',
  'note',
  'raw_expression',
];

/**
 * Sanitasi field teks dari potensi CSV Injection (Formula Injection)
 * Menambahkan prefix "'" jika string diawali dengan '=', '+', '-', atau '@'
 * @param {string|null|undefined} value
 * @returns {string}
 */
const sanitizeCsvField = (value) => {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/^[=+\-@]/.test(str)) {
    return `'${str}`;
  }
  return str;
};

/**
 * Format Date ke YYYY-MM-DD
 * @param {Date|string} dateVal
 * @returns {string}
 */
const formatDate = (dateVal) => {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
};

/**
 * Export daftar transaksi ke format CSV (dengan UTF-8 BOM)
 * @param {Object} [filters={}]
 * @param {string} [filters.startDate]
 * @param {string} [filters.endDate]
 * @param {string} [filters.type]
 * @param {string} [filters.accountId]
 * @returns {Promise<string>}
 */
const exportTransactionsToCsv = async (filters = {}) => {
  const { startDate, endDate, type, accountId } = filters;
  const query = {};

  if (startDate || endDate) {
    query.date = {};
    if (startDate) {
      const start = new Date(startDate);
      if (!Number.isNaN(start.getTime())) {
        query.date.$gte = start;
      }
    }
    if (endDate) {
      const end = new Date(endDate);
      if (!Number.isNaN(end.getTime())) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(String(endDate).trim())) {
          end.setUTCHours(23, 59, 59, 999);
        }
        query.date.$lte = end;
      }
    }
    if (Object.keys(query.date).length === 0) {
      delete query.date;
    }
  }

  if (type) {
    query.type = String(type).trim().toLowerCase();
  }

  if (accountId) {
    query.account_id = accountId;
  }

  const transactions = await Transaction.find(query)
    .populate('account_id', 'name')
    .populate('destination_account_id', 'name')
    .populate('category_id', 'name')
    .sort({ date: -1 })
    .lean();

  const rows = transactions.map((tx) => ({
    date: formatDate(tx.date),
    type: tx.type || '',
    amount: tx.amount ?? 0,
    account: sanitizeCsvField(tx.account_id?.name || ''),
    destination_account: sanitizeCsvField(tx.destination_account_id?.name || ''),
    admin_fee: tx.admin_fee ?? 0,
    category: sanitizeCsvField(tx.category_id?.name || ''),
    note: sanitizeCsvField(tx.note || ''),
    raw_expression: sanitizeCsvField(tx.raw_expression || ''),
  }));

  const csvString = stringify(rows, {
    header: true,
    columns: CSV_COLUMNS,
  });

  return `\uFEFF${csvString}`;
};

/**
 * Import transaksi dari buffer file CSV
 * @param {Buffer} fileBuffer
 * @returns {Promise<{ totalRows: number, importedCount: number, failedCount: number, errors: Array<{ row: number, message: string }> }>}
 */
const importTransactionsFromCsv = async (fileBuffer) => {
  if (!fileBuffer || !Buffer.isBuffer(fileBuffer)) {
    throw new InvariantError('File CSV tidak ditemukan atau tidak valid');
  }

  let records;
  try {
    records = parse(fileBuffer, {
      columns: true,
      trim: true,
      skip_empty_lines: true,
      bom: true,
    });
  } catch (error) {
    throw new InvariantError(`Gagal membaca file CSV: ${error.message}`);
  }

  const [accounts, categories] = await Promise.all([
    Account.find().lean(),
    Category.find().lean(),
  ]);

  const accountMap = new Map(
    accounts.map((acc) => [acc.name.trim().toLowerCase(), acc])
  );
  const categoryMap = new Map(
    categories.map((cat) => [cat.name.trim().toLowerCase(), cat])
  );

  const validTransactions = [];
  const errors = [];

  for (let i = 0; i < records.length; i++) {
    const row = records[i];
    const rowNumber = i + 2; // Baris 1 adalah header
    const rowErrors = [];

    // 1. Validasi type
    const type = String(row.type || '').trim().toLowerCase();
    if (!ALLOWED_TYPES.includes(type)) {
      rowErrors.push(
        `Tipe transaksi '${row.type || ''}' tidak valid (harus income, expense, atau transfer)`
      );
    }

    // 2. Validasi amount (angka positif)
    const amount = Number(row.amount);
    if (
      row.amount === undefined ||
      row.amount === null ||
      String(row.amount).trim() === '' ||
      Number.isNaN(amount) ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      rowErrors.push('Nominal (amount) harus berupa angka positif');
    }

    // 3. Validasi date
    const dateStr = String(row.date || '').trim();
    const parsedDate = dateStr ? new Date(dateStr) : new Date(NaN);
    if (!dateStr || Number.isNaN(parsedDate.getTime())) {
      rowErrors.push(`Tanggal '${row.date || ''}' tidak valid`);
    }

    // 4. Validasi account
    const accountName = String(row.account || '').trim();
    const sourceAccount = accountName
      ? accountMap.get(accountName.toLowerCase())
      : null;
    if (!sourceAccount) {
      rowErrors.push(`Akun '${accountName}' tidak ditemukan`);
    }

    // 5. Validasi destination_account jika transfer
    let destinationAccountId = null;
    if (type === 'transfer') {
      const destAccountName = String(row.destination_account || '').trim();
      if (!destAccountName) {
        rowErrors.push('Akun tujuan (destination_account) wajib diisi untuk tipe transfer');
      } else {
        const destAccount = accountMap.get(destAccountName.toLowerCase());
        if (!destAccount) {
          rowErrors.push(`Akun tujuan '${destAccountName}' tidak ditemukan`);
        } else if (sourceAccount && String(sourceAccount._id) === String(destAccount._id)) {
          rowErrors.push('Akun asal dan akun tujuan tidak boleh sama');
        } else {
          destinationAccountId = destAccount._id;
        }
      }
    }

    // 6. Validasi category jika income/expense
    let categoryId = null;
    if (type === 'income' || type === 'expense') {
      const categoryName = String(row.category || '').trim();
      if (categoryName) {
        const foundCategory = categoryMap.get(categoryName.toLowerCase());
        if (!foundCategory) {
          rowErrors.push(`Kategori '${categoryName}' tidak ditemukan`);
        } else {
          categoryId = foundCategory._id;
        }
      }
    }

    // 7. Validasi admin_fee opsional
    let adminFee = 0;
    if (type === 'transfer' && row.admin_fee !== undefined && String(row.admin_fee).trim() !== '') {
      const parsedFee = Number(row.admin_fee);
      if (Number.isNaN(parsedFee) || !Number.isFinite(parsedFee) || parsedFee < 0) {
        rowErrors.push('Biaya admin (admin_fee) harus berupa angka lebih besar atau sama dengan 0');
      } else {
        adminFee = parsedFee;
      }
    }

    if (rowErrors.length > 0) {
      errors.push({
        row: rowNumber,
        message: rowErrors.join('; '),
      });
      continue;
    }

    const rawExpr =
      row.raw_expression !== undefined && String(row.raw_expression).trim() !== ''
        ? String(row.raw_expression).trim()
        : String(amount);

    validTransactions.push({
      type,
      amount,
      raw_expression: rawExpr,
      account_id: sourceAccount._id,
      destination_account_id: destinationAccountId,
      admin_fee: type === 'transfer' ? adminFee : 0,
      category_id: categoryId,
      note: row.note ? String(row.note).trim() : '',
      date: parsedDate,
    });
  }

  if (validTransactions.length > 0) {
    await Transaction.insertMany(validTransactions);
  }

  return {
    totalRows: records.length,
    importedCount: validTransactions.length,
    failedCount: errors.length,
    errors,
  };
};

export { exportTransactionsToCsv, importTransactionsFromCsv };
