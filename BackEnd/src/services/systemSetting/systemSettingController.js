import {
  updatePassword,
  updateAutoLock,
  getAuthStatusService,
  loginService,
} from './systemSettingService.js';
import TokenManager from '../../security/tokenManager.js';
import response from '../../utils/response.js';

const loginHandler = async (req, res, next) => {
  try {
    const { password } = req.body;
    const {
      accessToken,
      timeoutMinutes,
      auto_lock_timeout_minutes,
      isDefaultPassword,
    } = await loginService(password);

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: timeoutMinutes * 60 * 1000,
    });

    return response(res, 200, 'Login Berhasil', {
      authenticated: true,
      timeoutMinutes,
      auto_lock_timeout_minutes,
      isDefaultPassword,
    });
  } catch (error) {
    next(error);
  }
};

const getAuthMeHandler = async (_, res, next) => {
  try {
    const status = await getAuthStatusService();
    return response(res, 200, 'Sesi aktif', status);
  } catch (error) {
    next(error);
  }
};

const logoutHandler = (_, res) => {
  res.clearCookie('accessToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
  });
  return response(res, 200, 'Logout Berhasil');
};

const updatePasswordHandler = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    await updatePassword({ currentPassword, newPassword });

    return response(res, 200, 'Master password berhasil diperbarui');
  } catch (error) {
    next(error);
  }
};

const updateAutoLockHandler = async (req, res, next) => {
  try {
    const { auto_lock_timeout_minutes } = req.body;

    const result = await updateAutoLock({ auto_lock_timeout_minutes });

    const newToken = TokenManager.generateAccessToken({ authenticated: true }, result);

    res.cookie('accessToken', newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: result * 60 * 1000,
    });

    return response(res, 200, `Durasi auto-lock berhasil diperbarui menjadi ${result} menit`, {
      auto_lock_timeout_minutes: result,
      timeoutMinutes: result,
    });
  } catch (error) {
    next(error);
  }
};

export {
  loginHandler,
  getAuthMeHandler,
  logoutHandler,
  updatePasswordHandler,
  updateAutoLockHandler,
};

