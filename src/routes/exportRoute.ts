import { Router } from 'express'
import ExportController from '../controllers/exportController'

const router = Router()

/**
 * POST /api/export/jql
 * Body: { jql: "project = PROJ AND status = Done" }
 */
router.post('/jql', ExportController.exportByJQL)

export default router
