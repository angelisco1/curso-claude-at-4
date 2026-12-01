import { Router } from 'express'
import { TableController } from '@controllers/table.controller.js'
import { dbConfig } from '@config/database.js'
import { SqliteTableRepository } from '@repositories/table.repository.js'
import { TableService } from '@services/table.service.js'
import { authenticate, authorize } from '@shared/infrastructure/http/middlewares.js'

const tableRepository = new SqliteTableRepository(dbConfig)
const tableService = new TableService(tableRepository)
const tableController = new TableController(tableService)

const STAFF = ['admin', 'manager', 'camarero']

const router = Router({ mergeParams: true })

// Rutas fijas antes de las que llevan :id
router.post('/validate-reservation', authenticate, tableController.validateReservation)
router.post('/occupy-reserved', authenticate, tableController.occupyReserved)

router.post('/', authenticate, authorize(['admin']), tableController.create)
router.get('/', authenticate, authorize(STAFF), tableController.getAll)
router.get('/:id', authenticate, authorize(STAFF), tableController.getById)
router.put('/:id', authenticate, authorize(['admin']), tableController.update)
router.delete('/:id', authenticate, authorize(['admin']), tableController.delete)
router.patch('/:id/status', authenticate, authorize(STAFF), tableController.updateStatus)
router.post('/:id/occupy', authenticate, tableController.occupy)

export default router
