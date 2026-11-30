import multer from 'multer';
import { InvariantError } from '../../exceptions/index.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

const fileFilter = (req, file, cb) => {
  const isCsvExt =
    typeof file.originalname === 'string' &&
    file.originalname.toLowerCase().endsWith('.csv');

  if (!isCsvExt) {
    return cb(new InvariantError('Hanya file dengan format .csv yang diperbolehkan'), false);
  }

  return cb(null, true);
};

const uploadCsv = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter,
});

export { uploadCsv };
export default uploadCsv;
