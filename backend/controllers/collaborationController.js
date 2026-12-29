const prisma = require('../prisma/client');

const isOptionalHttpUrl = (value) => {
  if (value == null || value === '') return true;
  if (typeof value !== 'string' || value.includes(',')) return false;

  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

const parseImageUrls = (value) => {
  if (value === undefined) return { images: undefined };
  if (value == null || value === '') return { images: [] };

  const images = Array.isArray(value)
    ? value.map((url) => (typeof url === 'string' ? url.trim() : ''))
    : typeof value === 'string'
      ? value.split(',').map((url) => url.trim())
      : null;

  if (!images) return { error: 'Gallery images must be URLs separated by commas.' };

  const filteredImages = images.filter(Boolean);
  if (!filteredImages.every(isOptionalHttpUrl)) {
    return {
      error: 'Gallery image URLs must be valid HTTP or HTTPS URLs.',
    };
  }

  return { images: filteredImages };
};

const parsePartneredEvents = (value) => {
  if (value === undefined) return { partneredEvents: undefined };
  if (value == null || value === '') return { partneredEvents: [] };

  const events = Array.isArray(value)
    ? value.map((event) => (typeof event === 'string' ? event.trim() : null))
    : typeof value === 'string'
      ? value.split(',').map((event) => event.trim())
      : null;

  if (!events || events.some((event) => event === null)) {
    return { error: 'Partnered events must be text separated by commas.' };
  }

  return { partneredEvents: events.filter(Boolean) };
};

const getCollaborationData = (body, partial = false) => {
  const {
    name,
    description,
    logoUrl,
    images,
    partneredEvents,
    websiteUrl,
    date,
    displayOrder,
  } = body;

  if (!partial && (typeof name !== 'string' || !name.trim())) {
    return { error: 'Partner name is required.' };
  }
  if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
    return { error: 'Partner name must not be empty.' };
  }
  if (description !== undefined && description !== null && typeof description !== 'string') {
    return { error: 'Description must be text.' };
  }
  if (!isOptionalHttpUrl(logoUrl) || !isOptionalHttpUrl(websiteUrl)) {
    return { error: 'Logo and website URLs must be valid HTTP or HTTPS URLs.' };
  }
  const parsedImages = parseImageUrls(images);
  if (parsedImages.error) return { error: parsedImages.error };
  const parsedPartneredEvents = parsePartneredEvents(partneredEvents);
  if (parsedPartneredEvents.error) {
    return { error: parsedPartneredEvents.error };
  }

  let parsedDate;
  if (date !== undefined && date !== null && date !== '') {
    parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) {
      return { error: 'Date must be a valid date.' };
    }
  }

  let parsedDisplayOrder;
  if (displayOrder !== undefined && displayOrder !== null && displayOrder !== '') {
    parsedDisplayOrder = Number(displayOrder);
    if (!Number.isSafeInteger(parsedDisplayOrder)) {
      return { error: 'Display order must be a whole number.' };
    }
  }

  return {
    data: {
      ...(name !== undefined ? { name: name.trim() } : {}),
      ...(description !== undefined
        ? { description: description?.trim() || null }
        : {}),
      ...(logoUrl !== undefined
        ? { logoUrl: logoUrl?.trim() || null }
        : {}),
      ...(parsedImages.images !== undefined
        ? { images: parsedImages.images }
        : {}),
      ...(parsedPartneredEvents.partneredEvents !== undefined
        ? { partneredEvents: parsedPartneredEvents.partneredEvents }
        : {}),
      ...(websiteUrl !== undefined
        ? { websiteUrl: websiteUrl?.trim() || null }
        : {}),
      ...(date !== undefined
        ? { date: parsedDate || null }
        : {}),
      ...(displayOrder !== undefined
        ? { displayOrder: parsedDisplayOrder ?? null }
        : {}),
    },
  };
};

const getCollaborations = async (_req, res) => {
  try {
    const collaborations = await prisma.collaboration.findMany({
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
    });
    res.json(collaborations);
  } catch (error) {
    console.error('Get collaborations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const createCollaboration = async (req, res) => {
  const result = getCollaborationData(req.body || {});
  if (result.error) {
    return res.status(400).json({ message: result.error });
  }

  try {
    const collaboration = await prisma.collaboration.create({
      data: result.data,
    });
    res.status(201).json(collaboration);
  } catch (error) {
    console.error('Create collaboration error:', error);
    res.status(400).json({ message: 'Failed to create partner.' });
  }
};

const updateCollaboration = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid partner ID.' });
  }

  const result = getCollaborationData(req.body || {}, true);
  if (result.error) {
    return res.status(400).json({ message: result.error });
  }

  try {
    const collaboration = await prisma.collaboration.update({
      where: { id },
      data: result.data,
    });
    res.json(collaboration);
  } catch (error) {
    console.error('Update collaboration error:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ message: 'Partner not found.' });
    }
    res.status(500).json({ message: 'Failed to update partner.' });
  }
};

const deleteCollaboration = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ message: 'Invalid partner ID.' });
  }

  try {
    await prisma.collaboration.delete({ where: { id } });
    res.json({ message: 'Partner deleted.' });
  } catch (error) {
    console.error('Delete collaboration error:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ message: 'Partner not found.' });
    }
    res.status(500).json({ message: 'Failed to delete partner.' });
  }
};

module.exports = {
  getCollaborations,
  createCollaboration,
  updateCollaboration,
  deleteCollaboration,
};
