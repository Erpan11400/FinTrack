import multer from 'multer';
import response from '../utils/response.js';
import { ClientError } from '../exceptions/index.js';

const ErrorHandler = (err, req, res, next) => {
    // Handle ClientError and its subclasses (InvariantError, NotFoundError)
    if (err instanceof ClientError) {
        return response(res, err.statusCode, err.message)
    }

    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return response(
                res,
                400,
                'Ukuran file terlalu besar. Maksimal ukuran file adalah 5MB'
            );
        }
        return response(res, 400, `Kesalahan unggah file: ${err.message}`);
    }

    if (err.name === 'ValidationError') {
        return response(res, 400, err.message, null);
    }

    const status = err.statusCode || err.status || 500;
    const message = err.message || 'Internal Server Error';

    console.error('Unhandled error:', err);
    return response(res, status, message, null);
};

export default ErrorHandler;