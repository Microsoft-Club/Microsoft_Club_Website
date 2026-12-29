const express = require('express');
const multer = require('multer');
const {
  uploadBlogAuthorImage,
  getBlogs,
  getBlogById,
  createBlog,
  submitBlog,
  getPendingBlogs,
  approveBlog,
  rejectBlog,
  updateBlog,
  deleteBlog,
} = require('../controllers/blogController');
const authMiddleware = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/authMiddleware');
const rateLimit = require('../middleware/rateLimit');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed.'));
    }
  },
});

const handleUpload = (field) => (req, res, next) => {
  upload.single(field)(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        message:
          err.code === 'LIMIT_FILE_SIZE'
            ? 'File size exceeds 10MB limit.'
            : err.message || 'File upload error.',
      });
    }
    next();
  });
};

const submitLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: 'Too many submissions. Please try again in an hour.',
});

router.get('/', getBlogs);
// Public: members submit posts for review (saved as Pending).
router.post('/submit', submitLimit, handleUpload('image'), submitBlog);
// Admin review queue. Keep these above '/:id' so "pending" isn't read as an id.
router.get('/pending', authMiddleware, requireRole('Marketing'), getPendingBlogs);
router.patch('/:id/approve', authMiddleware, requireRole('Marketing'), approveBlog);
router.patch('/:id/reject', authMiddleware, requireRole('Marketing'), rejectBlog);
router.post(
  '/:id/author-image',
  authMiddleware,
  requireRole('Marketing'),
  handleUpload('image'),
  uploadBlogAuthorImage
);
router.get('/:id', getBlogById);
router.post('/', authMiddleware, requireRole('Marketing'), handleUpload('image'), createBlog);
router.put('/:id', authMiddleware, requireRole('Marketing'), updateBlog);
router.delete('/:id', authMiddleware, requireRole('Marketing'), deleteBlog);

module.exports = router;
