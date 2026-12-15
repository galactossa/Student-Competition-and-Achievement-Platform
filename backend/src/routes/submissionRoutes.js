const express = require('express');
const AppError = require('../utils/appError');
const auth = require('../middlewares/auth');
const role = require('../middlewares/role');
const validate = require('../middlewares/validate');
const { removeSubmissionUpload, uploadSubmissionFile } = require('../middlewares/submissionUpload');
const submissionController = require('../controllers/submissionController');
const {
  createSubmissionSchema,
  submissionIdSchema,
  updateSubmissionSchema,
  versionParamsSchema
} = require('../validators/submissionValidator');

const router = express.Router();
const studentOnly = [auth, role('mahasiswa')];
const fileReaders = [auth, role('mahasiswa', 'admin_pka', 'super_admin')];

function validateParams(schema, source = 'params') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) return next(new AppError('Parameter submission tidak valid.', 422));
    req[source] = result.data;
    return next();
  };
}

function validateUpload(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      try {
        removeSubmissionUpload(req);
      } catch (error) {
        return next(error);
      }
      return next(new AppError('Data submission belum valid.', 422, result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message
      }))));
    }
    req.body = result.data;
    return next();
  };
}

router.get('/me', ...studentOnly, submissionController.listMine);
router.get(
  '/:id/versions/:version/file',
  ...fileReaders,
  validateParams(versionParamsSchema),
  submissionController.downloadVersion
);
router.post('/', ...studentOnly, uploadSubmissionFile, validateUpload(createSubmissionSchema), submissionController.create);
router.put(
  '/:id',
  ...studentOnly,
  validateParams(submissionIdSchema),
  uploadSubmissionFile,
  validateUpload(updateSubmissionSchema),
  submissionController.update
);

module.exports = router;
