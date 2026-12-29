const prisma = require('../prisma/client');
const { uploadBufferToR2 } = require('../services/r2Service');

const DEFAULT_AUTHOR_IMAGE = '/blog-author-placeholder.svg';
const PUBLISHED = 'Published';
const PENDING = 'Pending';
const REJECTED = 'Rejected';

// Review details are for admins only, so public responses leave them out.
const ADMIN_ONLY_FIELDS = { submitterEmail: true, reviewedAt: true };

// Limits for member submissions (admins aren't limited).
const MAX_SUBMISSION_TITLE = 200;
const MAX_SUBMISSION_AUTHOR = 100;
const MAX_SUBMISSION_CONTENT = 100000;
const MAX_SUBMISSION_TAGS = 10;

const isEmail = (value) =>
  typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const ensureUniqueSlug = async (base, excludeId = null) => {
  let candidate = base;
  let suffix = 2;
  while (true) {
    const existing = await prisma.blog.findFirst({
      where: {
        slug: candidate,
        ...(excludeId != null ? { NOT: { id: Number(excludeId) } } : {}),
      },
      select: { id: true },
    });
    if (!existing) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
};

const resolveSlug = async ({ slug, title, excludeId = null }) => {
  const base = slugify(slug !== undefined ? slug : title);
  if (!base) return null;
  return ensureUniqueSlug(base, excludeId);
};

const isHttpUrl = (value) => {
  if (typeof value !== 'string' || !value.trim()) return false;

  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
};

const normalizeAuthorImage = (value) => {
  if (value == null) return DEFAULT_AUTHOR_IMAGE;
  if (typeof value !== 'string') return false;

  const trimmed = value.trim();
  if (!trimmed || trimmed === DEFAULT_AUTHOR_IMAGE) {
    return DEFAULT_AUTHOR_IMAGE;
  }

  return isHttpUrl(trimmed) ? trimmed : false;
};

const getUploadedImageUrl = (result) => {
  if (result.storage !== 'local-fallback') {
    return result.url;
  }

  if (
    process.env.NODE_ENV === 'production' ||
    process.env.ALLOW_LOCAL_IMAGE_UPLOADS !== 'true'
  ) {
    return null;
  }

  const backendUrl = (
    process.env.BACKEND_PUBLIC_URL || `http://localhost:${process.env.PORT || 5000}`
  ).replace(/\/+$/, '');

  const encodedKey = result.key
    .split('/')
    .map(encodeURIComponent)
    .join('/');

  return `${backendUrl}/uploads/${encodedKey}`;
};

const optionalSocialUrl = (value, domain) => {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== 'string') return false;

  const trimmed = value.trim();
  if (!trimmed) return null;

  return isSocialProfileUrl(trimmed, domain) ? trimmed : false;
};

const isSocialProfileUrl = (value, domain) => {
  if (typeof value !== 'string') return false;

  try {
    const url = new URL(value.trim());
    return (
      url.protocol === 'https:' &&
      (url.hostname === domain || url.hostname.endsWith(`.${domain}`))
    );
  } catch {
    return false;
  }
};

const uploadBlogAuthorImage = async (req, res) => {
  const blogId = Number(req.params.id);

  if (!Number.isSafeInteger(blogId) || blogId <= 0) {
    return res.status(400).json({ message: 'Invalid blog ID.' });
  }

  if (!req.file) {
    return res.status(400).json({ message: 'No image file uploaded.' });
  }

  try {
    const blog = await prisma.blog.findUnique({ where: { id: blogId } });
    if (!blog) {
      return res.status(404).json({ message: 'Blog not found.' });
    }

    const result = await uploadBufferToR2(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      'blogs',
      `author-${blogId}`
    );

    // The existing service can save locally if R2 isn't available.
    // Don't save its R2-looking URL to the database in that case.
    const imageUrl = getUploadedImageUrl(result);

    if (!imageUrl) {
      return res.status(503).json({
        message: 'Image upload requires Cloudflare R2, or enable local uploads for development.',
      });
    }

    const updatedBlog = await prisma.blog.update({
      where: { id: blogId },
      data: { authorImage: imageUrl },
    });

    return res.json({ authorImage: updatedBlog.authorImage });
  } catch (error) {
    console.error('Upload blog author image error:', error);
    return res.status(500).json({ message: 'Failed to upload author image.' });
  }
};

const getBlogs = async (req, res) => {
  try {
    const blogs = await prisma.blog.findMany({
      where: { status: PUBLISHED },
      omit: ADMIN_ONLY_FIELDS,
      orderBy: { createdAt: 'desc' },
    });
    res.json(blogs);
  } catch (error) {
    console.error('Get blogs error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getBlogById = async (req, res) => {
  const { id } = req.params;
  try {
    const numericId = Number(id);
    const blog =
      Number.isInteger(numericId) && String(numericId) === id
        ? await prisma.blog.findUnique({ where: { id: numericId }, omit: ADMIN_ONLY_FIELDS })
        : await prisma.blog.findUnique({ where: { slug: id }, omit: ADMIN_ONLY_FIELDS });
    // Pending and rejected posts stay hidden from the public.
    if (!blog || blog.status !== PUBLISHED) {
      return res.status(404).json({ message: 'Blog not found' });
    }
    res.json(blog);
  } catch (error) {
    console.error('Get blog error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Validates a new post from req.body / req.file.
// Returns { status, message } on error, or { data } ready for prisma.blog.create.
const buildNewBlogData = async (req) => {
    const { title, content, author, tags, instagramUrl, linkedinUrl, authorImage, slug } =
      req.body || {};

    const contentText =
      typeof content === 'string'
        ? content.replace(/<[^>]*>/g, '').replace(/&nbsp;/gi, ' ').trim()
        : '';

    if (
      typeof title !== 'string' ||
      !title.trim() ||
      !contentText ||
      typeof author !== 'string' ||
      !author.trim()
    ) {
      return { status: 400, message: 'Title, content, and author are required.' };
    }

    const instagram = optionalSocialUrl(instagramUrl, 'instagram.com');
    const linkedin = optionalSocialUrl(linkedinUrl, 'linkedin.com');

    if (instagram === false || linkedin === false) {
      return {
        status: 400,
        message: 'Instagram and LinkedIn links must be valid HTTPS profile URLs.',
      };
    }

    let authorImageUrl;

    if (req.file) {
      const result = await uploadBufferToR2(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype,
        'blogs',
        'blog-author'
      );

      authorImageUrl = getUploadedImageUrl(result);

      if (!authorImageUrl) {
        return {
          status: 503,
          message: 'Image upload requires Cloudflare R2, or enable local uploads for development.',
        };
      }
    } else {
      authorImageUrl = normalizeAuthorImage(authorImage);

      if (authorImageUrl === false) {
        return { status: 400, message: 'Provide a valid HTTP or HTTPS author image URL.' };
      }
    }

    const tagsArr = Array.isArray(tags)
      ? tags
      : typeof tags === 'string'
        ? tags.split(',').map((tag) => tag.trim()).filter(Boolean)
        : [];

    const resolvedSlug = await resolveSlug({ slug, title });

    return {
      data: {
        title,
        content,
        author,
        authorImage: authorImageUrl,
        instagramUrl: instagram,
        linkedinUrl: linkedin,
        tags: tagsArr,
        slug: resolvedSlug,
      },
    };
};

// Admin-created posts go live straight away.
const createBlog = async (req, res) => {
  try {
    const built = await buildNewBlogData(req);
    if (!built.data) {
      return res.status(built.status).json({ message: built.message });
    }

    const blog = await prisma.blog.create({
      data: { ...built.data, status: PUBLISHED },
    });

    return res.status(201).json(blog);
  } catch (error) {
    console.error('Create blog error:', error);
    return res.status(400).json({ message: 'Invalid data', error: error.message });
  }
};

// Public: a member submits a post. It stays hidden until an admin approves it.
const submitBlog = async (req, res) => {
  try {
    const { title, author, content, tags, submitterEmail } = req.body || {};

    if (!isEmail(submitterEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    if (
      (typeof title === 'string' && title.trim().length > MAX_SUBMISSION_TITLE) ||
      (typeof author === 'string' && author.trim().length > MAX_SUBMISSION_AUTHOR) ||
      (typeof content === 'string' && content.length > MAX_SUBMISSION_CONTENT)
    ) {
      return res.status(400).json({ message: 'Your post is too long.' });
    }

    // Members can't choose the slug; it comes from the title.
    req.body = { ...req.body, slug: undefined };

    const built = await buildNewBlogData(req);
    if (!built.data) {
      return res.status(built.status).json({ message: built.message });
    }

    await prisma.blog.create({
      data: {
        ...built.data,
        title: built.data.title.trim(),
        author: built.data.author.trim(),
        tags: built.data.tags.slice(0, MAX_SUBMISSION_TAGS),
        submitterEmail: submitterEmail.trim(),
        status: PENDING,
      },
    });

    return res.status(201).json({
      message: 'Thanks! Your post was submitted and will appear once an admin approves it.',
    });
  } catch (error) {
    console.error('Submit blog error:', error);
    return res.status(400).json({ message: 'Could not submit your post.' });
  }
};

// Admin: posts waiting for review, oldest first.
const getPendingBlogs = async (req, res) => {
  try {
    const blogs = await prisma.blog.findMany({
      where: { status: PENDING },
      orderBy: { createdAt: 'asc' },
    });
    res.json(blogs);
  } catch (error) {
    console.error('Get pending blogs error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const setBlogStatus = (status) => async (req, res) => {
  const blogId = Number(req.params.id);

  if (!Number.isSafeInteger(blogId) || blogId <= 0) {
    return res.status(400).json({ message: 'Invalid blog ID.' });
  }

  try {
    const existing = await prisma.blog.findUnique({
      where: { id: blogId },
      select: { id: true },
    });
    if (!existing) {
      return res.status(404).json({ message: 'Blog not found.' });
    }

    const blog = await prisma.blog.update({
      where: { id: blogId },
      data: {
        status,
        reviewedAt: new Date(),
        // Date an approved post by when it went live, not when it was submitted.
        ...(status === PUBLISHED ? { createdAt: new Date() } : {}),
      },
    });
    return res.json(blog);
  } catch (error) {
    console.error('Review blog error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

const approveBlog = setBlogStatus(PUBLISHED);
const rejectBlog = setBlogStatus(REJECTED);

const updateBlog = async (req, res) => {
  const { id } = req.params;
  try {
    const { title, content, author, tags, instagramUrl, linkedinUrl, authorImage, slug } =
      req.body || {};
    const tagsArr = Array.isArray(tags)
      ? tags
      : typeof tags === 'string'
        ? tags.split(',').map((s) => s.trim()).filter(Boolean)
        : undefined;

    const instagram = optionalSocialUrl(instagramUrl, 'instagram.com');
    const linkedin = optionalSocialUrl(linkedinUrl, 'linkedin.com');

    if (instagram === false || linkedin === false) {
      return res.status(400).json({
        message: 'Instagram and LinkedIn links must be valid HTTPS profile URLs.',
      });
    }

    let authorImageUrl;

    if (authorImage !== undefined) {
      authorImageUrl = normalizeAuthorImage(authorImage);

      if (authorImageUrl === false) {
        return res.status(400).json({
          message: 'Author image must be a valid HTTP or HTTPS URL.',
        });
      }
    }

    let slugData = {};
    if (slug !== undefined) {
      slugData = { slug: await resolveSlug({ slug, title, excludeId: id }) };
    } else {
      const existing = await prisma.blog.findUnique({
        where: { id: Number(id) },
        select: { slug: true, title: true },
      });
      if (existing && !existing.slug) {
        slugData = {
          slug: await resolveSlug({
            title: title ?? existing.title,
            excludeId: id,
          }),
        };
      }
    }

    const blog = await prisma.blog.update({
      where: { id: Number(id) },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(content !== undefined ? { content } : {}),
        ...(author !== undefined ? { author } : {}),
        ...(tagsArr !== undefined ? { tags: tagsArr } : {}),
        ...(instagram !== undefined ? { instagramUrl: instagram } : {}),
        ...(linkedin !== undefined ? { linkedinUrl: linkedin } : {}),
        ...(authorImageUrl !== undefined ? { authorImage: authorImageUrl } : {}),
        ...slugData,
      },
    });
    res.json(blog);
  } catch (error) {
    console.error('Update blog error:', error);
    res.status(400).json({ message: 'Invalid data', error: error.message });
  }
};

const deleteBlog = async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.blog.delete({
      where: { id: Number(id) },
    });
    res.json({ message: 'Blog deleted' });
  } catch (error) {
    console.error('Delete blog error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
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
};