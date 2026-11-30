import {
  exportTransactionsToCsv,
  importTransactionsFromCsv,
} from './exportImportService.js';
import response from '../../utils/response.js';

const exportTransactionsHandler = async (req, res, next) => {
  try {
    const { startDate, endDate, type, accountId } = req.query || {};
    const csvData = await exportTransactionsToCsv({
      startDate,
      endDate,
      type,
      accountId,
    });

    const timestamp = Date.now();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="transactions-${timestamp}.csv"`
    );

    return res.status(200).send(csvData);
  } catch (error) {
    next(error);
  }
};

const importTransactionsHandler = async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return response(res, 400, 'File CSV wajib diunggah');
    }

    const result = await importTransactionsFromCsv(req.file.buffer);

    return response(res, 200, 'Proses import transaksi selesai', result);
  } catch (error) {
    next(error);
  }
};

export { exportTransactionsHandler, importTransactionsHandler };
