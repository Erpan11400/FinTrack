import { Router } from 'express'
import transactionRouter from '../services/transaction/transactionRoutes.js'
import accountRouter from '../services/account/accountRoutes.js'
import categoryRouter from '../services/category/categoryRoutes.js'
import systemSettingRouter from '../services/systemSetting/systemSettingRoutes.js'
import presetTransactionRouter from '../services/preset/presetTransactionRoutes.js'
import summaryRouter from '../services/summary/summaryRoutes.js'
import exportImportRouter from '../services/exportImport/exportImportRoutes.js'

const router = Router()

router.get('/', (_, res) => {
  res.send(`
    <b>Name</b>: FinTrack API<br>
    <b>Version</b>: 1.1.0<br>
    <b>Author</b>: Ervan Setyatama<br>
  `)
})

router.use('/transaction', transactionRouter)
router.use('/account', accountRouter)
router.use('/category', categoryRouter)
router.use('/system', systemSettingRouter)
router.use('/preset', presetTransactionRouter)
router.use('/summary', summaryRouter)
router.use('/exportImport', exportImportRouter)

export default router