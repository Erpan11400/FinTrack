import TokenManager from '../security/tokenManager.js'
import AuthenticationError from '../exceptions/authenticationError.js'

const authenticateToken = (req, _, next) => {
    const token = req.cookies?.accessToken || req.headers.authorization?.split(' ')[1]

    if (!token) {
        return next(new AuthenticationError('Autentikasi dibutuhkan / sesi berakhir'))
    }

    try {
        const decode = TokenManager.verifyAccessToken(token)
        req.user = decode
        next()
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return next(new AuthenticationError('Sesi telah berakhir, silakan login kembali'))
        }
        return next(new AuthenticationError('Token tidak valid'))
    }
}

export default authenticateToken