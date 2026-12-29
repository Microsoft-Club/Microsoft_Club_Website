import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import PixelButton from '../components/PixelButton';
import WindowCard from '../components/WindowCard';
import { api } from '../services/api';
import type {
  Event,
  Podcast,
  Member,
  Project,
  Blog,
  Collaboration,
  WaitingListEntry,
} from '../services/api';
import { resolveImageUrl } from '../utils/image';
import { getAdminRole, getAllowedTabs, TAB_LABELS } from '../utils/auth';
import type { DashboardTab } from '../utils/auth';
import ReactQuill from 'react-quill';

import 'react-quill/dist/quill.snow.css';

const toWhatsAppNumber = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('0')) return `92${digits.slice(1)}`;
  return digits;
};

const csvCell = (value: string | number) => {
  const text = String(value ?? '');
  const safeText = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
};

const Dashboard = () => {
  const navigate = useNavigate();
  const email = localStorage.getItem('mcg_admin_email');


  // Role-based access: each role only sees its own tabs
  const role = getAdminRole();
  const allowedTabs = getAllowedTabs(role);
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab') as DashboardTab | null;
  const activeTab: DashboardTab | null =
    requestedTab && allowedTabs.includes(requestedTab) ? requestedTab : allowedTabs[0] ?? null;
  const canAccess = (tab: DashboardTab) => allowedTabs.includes(tab);

  const [events, setEvents] = useState<Event[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [formState, setFormState] = useState<Partial<Event>>({
    title: '',
    description: '',
    date: '',
    type: 'upcoming',
    registrationLink: '',
    featured: false,
    slug: '',
    location: '',
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imagesText, setImagesText] = useState('');

  const [podcasts, setPodcasts] = useState<Podcast[]>([]);
  const [loadingPodcasts, setLoadingPodcasts] = useState(false);
  const [podcastForm, setPodcastForm] = useState<Partial<Podcast>>({
    title: '',
    description: '',
    youtubeLink: '',
    guest: '',
    date: '',
  });
  const [editingPodcastId, setEditingPodcastId] = useState<number | null>(null);
  const [podcastError, setPodcastError] = useState<string | null>(null);
  const [savingPodcast, setSavingPodcast] = useState(false);

  const [members, setMembers] = useState<Member[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [memberForm, setMemberForm] = useState<Partial<Member>>({
    name: '',
    role: '',
    tenure: '',
    image: '',
    linkedin: '',
    isCurrent: true,
    displayOrder: null,
  });
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null);
  const [savingMember, setSavingMember] = useState(false);
  const [memberError, setMemberError] = useState<string | null>(null);
  const [memberFilter, setMemberFilter] = useState<'all' | 'current' | 'alumni'>('all');
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [updatingMemberId, setUpdatingMemberId] = useState<number | null>(null);
  const [uploadingMemberImage, setUploadingMemberImage] = useState(false);
  const [memberImageUploadError, setMemberImageUploadError] = useState<string | null>(null);
  const [memberImagePreview, setMemberImagePreview] = useState<string | null>(null);

  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [projectForm, setProjectForm] = useState<{
    title: string;
    description: string;
    techStackText: string;
    githubLink: string;
    demoLink: string;
    contributorsText: string;
    imagesText: string;
  }>({
    title: '',
    description: '',
    techStackText: '',
    githubLink: '',
    demoLink: '',
    contributorsText: '',
    imagesText: '',
  });
  const [editingProjectId, setEditingProjectId] = useState<number | null>(null);
  const [savingProject, setSavingProject] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);

  const [collaborations, setCollaborations] = useState<Collaboration[]>([]);
  const [loadingCollaborations, setLoadingCollaborations] = useState(false);
  const [collaborationForm, setCollaborationForm] = useState({
    name: '',
    description: '',
    logoUrl: '',
    imagesText: '',
    partneredEventsText: '',
    websiteUrl: '',
    date: '',
    displayOrder: '',
  });
  const [editingCollaborationId, setEditingCollaborationId] = useState<number | null>(null);
  const [savingCollaboration, setSavingCollaboration] = useState(false);
  const [collaborationError, setCollaborationError] = useState<string | null>(null);

  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loadingBlogs, setLoadingBlogs] = useState(false);
  const [blogForm, setBlogForm] = useState<{
    title: string;
    author: string;
    content: string;
    tagsText: string;
  }>({
    title: '',
    author: '',
    content: '',
    tagsText: '',
  });
  const [editingBlogId, setEditingBlogId] = useState<number | null>(null);
  const [savingBlog, setSavingBlog] = useState(false);
  const [blogError, setBlogError] = useState<string | null>(null);

  // Accordion toggles to keep the dashboard usable as lists grow.
  const [waitingListOpen, setWaitingListOpen] = useState(true);
  const [eventsListOpen, setEventsListOpen] = useState(true);
  const [episodesListOpen, setEpisodesListOpen] = useState(true);
  const [membersListOpen, setMembersListOpen] = useState(true);
  const [projectsListOpen, setProjectsListOpen] = useState(true);
  const [collaborationsListOpen, setCollaborationsListOpen] = useState(true);
  const [blogsListOpen, setBlogsListOpen] = useState(true);
  const [pendingBlogs, setPendingBlogs] = useState<Blog[]>([]);
  const [loadingPendingBlogs, setLoadingPendingBlogs] = useState(false);
  const [reviewingBlogId, setReviewingBlogId] = useState<number | null>(null);

  // Inductions Waiting List state
  const [waitingList, setWaitingList] = useState<WaitingListEntry[]>([]);
  const [loadingWaitingList, setLoadingWaitingList] = useState(false);
  const [waitingListError, setWaitingListError] = useState<string | null>(null);
  const [waitingListSearch, setWaitingListSearch] = useState('');
  const [waitingListBatchFilter, setWaitingListBatchFilter] = useState<
    'all' | 'Batch 35' | 'Batch 36'
  >('all');

  const handleLogout = () => {
    localStorage.removeItem('mcg_admin_token');
    localStorage.removeItem('mcg_admin_email');
    navigate('/admin/login');
  };

  const loadWaitingList = async () => {
    setLoadingWaitingList(true);
    setWaitingListError(null);
    try {
      const res = await api.get<WaitingListEntry[]>('/api/waiting-list');
      setWaitingList(res.data);
    } catch (err: any) {
      console.error('Failed to load waiting list entries:', err);
      const status = err?.response?.status;
      const serverMsg = err?.response?.data?.message;
      if (status === 404) {
        setWaitingListError(
          'Waiting list API endpoint not found (404). Please ensure the latest backend with waiting-list routes is deployed and running.'
        );
      } else if (status === 401) {
        setWaitingListError('Your session has expired or is unauthorized. Please sign in again.');
      } else {
        setWaitingListError(serverMsg || 'Failed to load waiting list entries.');
      }
    } finally {
      setLoadingWaitingList(false);
    }
  };

  const handleDeleteWaitingListEntry = async (id: number) => {
    if (!confirm('Are you sure you want to remove this applicant from the waiting list?')) return;
    try {
      await api.delete(`/api/waiting-list/${id}`);
      await loadWaitingList();
    } catch (err: any) {
      console.error('Failed to delete waiting list entry:', err);
      const serverMsg = err?.response?.data?.message;
      setWaitingListError(serverMsg || 'Failed to delete waiting list entry.');
    }
  };

  const handleExportCSV = () => {
    if (!filteredWaitingList.length) return;
    const headers = ['ID', 'Name', 'GIKI Email', 'Phone', 'Batch', 'Faculty', 'Submitted At'];
    const rows = filteredWaitingList.map((entry) =>
      [
        entry.id,
        entry.name || '',
        entry.email || '',
        entry.phone || '',
        entry.batch || '',
        entry.faculty || '',
        new Date(entry.createdAt).toLocaleString(),
      ]
        .map(csvCell)
        .join(',')
    );
    const csvContent = `\uFEFF${[headers.join(','), ...rows].join('\r\n')}`;
    const url = URL.createObjectURL(
      new Blob([csvContent], { type: 'text/csv;charset=utf-8' })
    );
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `mcg_inductions_waiting_list_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredWaitingList = waitingList.filter((item) => {
    const matchesBatch =
      waitingListBatchFilter === 'all' || item.batch === waitingListBatchFilter;
    const q = waitingListSearch.toLowerCase().trim();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q) ||
      item.phone.toLowerCase().includes(q) ||
      item.faculty.toLowerCase().includes(q);
    return matchesBatch && matchesSearch;
  });

  const loadEvents = async () => {
    setLoadingEvents(true);
    try {
      const res = await api.get<Event[]>('/api/events');
      setEvents(res.data);
    } catch {
      setError('Failed to load events.');
    } finally {
      setLoadingEvents(false);
    }
  };

  useEffect(() => {
    // Only fetch data for tabs this role is allowed to use
    if (canAccess('waitingList')) loadWaitingList();
    if (canAccess('events')) loadEvents();
    if (canAccess('podcasts')) loadPodcasts();
    if (canAccess('members')) loadMembers();
    if (canAccess('projects')) loadProjects();
    if (canAccess('partners')) loadCollaborations();
    if (canAccess('blogs')) {
      loadBlogs();
      loadPendingBlogs();
    }
  }, []);


  const loadPodcasts = async () => {
    setLoadingPodcasts(true);
    try {
      const res = await api.get<Podcast[]>('/api/podcasts');
      setPodcasts(res.data);
    } catch {
      setPodcastError('Failed to load podcasts.');
    } finally {
      setLoadingPodcasts(false);
    }
  };

  const loadMembers = async () => {
    setLoadingMembers(true);
    try {
      const res = await api.get<Member[]>('/api/members');
      setMembers(res.data);
    } catch {
      setMemberError('Failed to load members.');
    } finally {
      setLoadingMembers(false);
    }
  };

  const loadProjects = async () => {
    setLoadingProjects(true);
    try {
      const res = await api.get<Project[]>('/api/projects');
      setProjects(res.data);
    } catch {
      setProjectError('Failed to load projects.');
    } finally {
      setLoadingProjects(false);
    }
  };

  const loadCollaborations = async () => {
    setLoadingCollaborations(true);
    try {
      const res = await api.get<Collaboration[]>('/api/collaborations');
      setCollaborations(res.data);
    } catch {
      setCollaborationError('Failed to load partners.');
    } finally {
      setLoadingCollaborations(false);
    }
  };

  const loadBlogs = async () => {
    setLoadingBlogs(true);
    try {
      const res = await api.get<Blog[]>('/api/blogs');
      setBlogs(res.data);
    } catch {
      setBlogError('Failed to load blogs.');
    } finally {
      setLoadingBlogs(false);
    }
  };

  const loadPendingBlogs = async () => {
    setLoadingPendingBlogs(true);
    try {
      const res = await api.get<Blog[]>('/api/blogs/pending');
      setPendingBlogs(res.data);
    } catch {
      setBlogError('Failed to load pending submissions.');
    } finally {
      setLoadingPendingBlogs(false);
    }
  };

  const handleReviewBlog = async (id: number, action: 'approve' | 'reject') => {
    if (action === 'reject' && !confirm('Reject this submission? It will not be published.')) return;
    setReviewingBlogId(id);
    setBlogError(null);
    try {
      await api.patch(`/api/blogs/${id}/${action}`);
      if (editingBlogId === id) resetBlogForm();
      await Promise.all([loadBlogs(), loadPendingBlogs()]);
    } catch {
      setBlogError(`Failed to ${action} submission.`);
    } finally {
      setReviewingBlogId(null);
    }
  };

  const resetForm = () => {
    setFormState({
      title: '',
      description: '',
      date: '',
      type: 'upcoming',
      registrationLink: '',
      featured: false,
      slug: '',
      location: '',
    });
    setImagesText('');
    setEditingId(null);
  };

  const resetMemberForm = () => {
    setMemberForm({
      name: '',
      role: '',
      tenure: '',
      image: '',
      linkedin: '',
      isCurrent: true,
      displayOrder: null,
    });
    setEditingMemberId(null);
    setMemberImagePreview(null);
    setMemberImageUploadError(null);
  };

  const resetProjectForm = () => {
    setProjectForm({
      title: '',
      description: '',
      techStackText: '',
      githubLink: '',
      demoLink: '',
      contributorsText: '',
      imagesText: '',
    });
    setEditingProjectId(null);
  };

  const resetCollaborationForm = () => {
    setCollaborationForm({
      name: '',
      description: '',
      logoUrl: '',
      imagesText: '',
      partneredEventsText: '',
      websiteUrl: '',
      date: '',
      displayOrder: '',
    });
    setEditingCollaborationId(null);
  };

  const resetBlogForm = () => {
    setBlogForm({
      title: '',
      author: '',
      content: '',
      tagsText: '',
    });
    setEditingBlogId(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const payload = {
        title: formState.title || '',
        description: formState.description || '',
        date: formState.date || new Date().toISOString(),
        type: formState.type || 'upcoming',
        registrationLink: formState.registrationLink || undefined,
        featured: Boolean(formState.featured),
        slug: formState.slug || undefined,
        location: formState.location || undefined,
        images: imagesText
          ? imagesText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
      };

      if (editingId !== null) {
        await api.put(`/api/events/${editingId}`, payload);
      } else {
        await api.post('/api/events', payload);
      }

      await loadEvents();
      resetForm();
    } catch {
      setError('Failed to save event.');
    } finally {
      setSaving(false);
    }
  };

  const handleBlogSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavingBlog(true);
    setBlogError(null);

    try {
      const payload = {
        title: blogForm.title || '',
        author: blogForm.author || '',
        content: blogForm.content || '',
        tags: blogForm.tagsText
          ? blogForm.tagsText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
      };

      if (editingBlogId !== null) {
        await api.put(`/api/blogs/${editingBlogId}`, payload);
      } else {
        await api.post('/api/blogs', payload);
      }

      await Promise.all([loadBlogs(), loadPendingBlogs()]);
      resetBlogForm();
    } catch {
      setBlogError('Failed to save blog.');
    } finally {
      setSavingBlog(false);
    }
  };

  const handleMemberSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavingMember(true);
    setMemberError(null);

    try {
      const payload = {
        name: memberForm.name || '',
        role: memberForm.role || '',
        tenure: memberForm.tenure || '',
        image: memberForm.image || '',
        linkedin: memberForm.linkedin || '',
        isCurrent: memberForm.isCurrent ?? true,
        displayOrder: memberForm.displayOrder ?? null,
      };

      if (editingMemberId !== null) {
        await api.put(`/api/members/${editingMemberId}`, payload);
      } else {
        await api.post('/api/members', payload);
      }

      await loadMembers();
      resetMemberForm();
    } catch {
      setMemberError('Failed to save member.');
    } finally {
      setSavingMember(false);
    }
  };

  const handleProjectSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProject(true);
    setProjectError(null);

    try {
      const techStack = projectForm.techStackText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const contributors = projectForm.contributorsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const images = projectForm.imagesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        title: projectForm.title || '',
        description: projectForm.description || '',
        techStack,
        githubLink: projectForm.githubLink || '',
        demoLink: projectForm.demoLink || '',
        contributors,
        images,
      };

      if (editingProjectId !== null) {
        await api.put(`/api/projects/${editingProjectId}`, payload);
      } else {
        await api.post('/api/projects', payload);
      }

      await loadProjects();
      resetProjectForm();
    } catch {
      setProjectError('Failed to save project.');
    } finally {
      setSavingProject(false);
    }
  };

  const handleCollaborationSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavingCollaboration(true);
    setCollaborationError(null);

    const payload = {
      name: collaborationForm.name.trim(),
      description: collaborationForm.description.trim() || null,
      logoUrl: collaborationForm.logoUrl.trim() || null,
      images: collaborationForm.imagesText
        .split(',')
        .map((url) => url.trim())
        .filter(Boolean),
      partneredEvents: collaborationForm.partneredEventsText
        .split(',')
        .map((event) => event.trim())
        .filter(Boolean),
      websiteUrl: collaborationForm.websiteUrl.trim() || null,
      date: collaborationForm.date
        ? new Date(`${collaborationForm.date}T00:00:00.000Z`).toISOString()
        : null,
      displayOrder: collaborationForm.displayOrder
        ? Number(collaborationForm.displayOrder)
        : null,
    };

    try {
      if (editingCollaborationId !== null) {
        await api.put(
          `/api/collaborations/${editingCollaborationId}`,
          payload
        );
      } else {
        await api.post('/api/collaborations', payload);
      }

      await loadCollaborations();
      resetCollaborationForm();
    } catch (error: any) {
      setCollaborationError(
        error.response?.data?.message || 'Failed to save partner.'
      );
    } finally {
      setSavingCollaboration(false);
    }
  };

  const handleEditCollaboration = (collaboration: Collaboration) => {
    setEditingCollaborationId(collaboration.id);
    setCollaborationForm({
      name: collaboration.name,
      description: collaboration.description || '',
      logoUrl: collaboration.logoUrl || '',
      imagesText: (collaboration.images || []).join(', '),
      partneredEventsText: (collaboration.partneredEvents || []).join(', '),
      websiteUrl: collaboration.websiteUrl || '',
      date: collaboration.date ? collaboration.date.slice(0, 10) : '',
      displayOrder:
        collaboration.displayOrder == null
          ? ''
          : String(collaboration.displayOrder),
    });
    setCollaborationError(null);
  };

  const handleDeleteCollaboration = async (id: number) => {
    if (!confirm('Delete this partner?')) return;
    try {
      await api.delete(`/api/collaborations/${id}`);
      await loadCollaborations();
    } catch (error: any) {
      setCollaborationError(
        error.response?.data?.message || 'Failed to delete partner.'
      );
    }
  };

  const handleEdit = (event: Event) => {
    setEditingId(event.id);
    setFormState({
      title: event.title,
      description: event.description,
      date: event.date.slice(0, 10),
      type: event.type,
      registrationLink: event.registrationLink,
      featured: Boolean(event.featured),
      slug: event.slug || '',
      location: event.location || '',
    });
    setImagesText((event.images || []).join(', '));
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this event?')) return;
    try {
      await api.delete(`/api/events/${id}`);
      await loadEvents();
    } catch {
      setError('Failed to delete event.');
    }
  };

  const handleEditMember = (member: Member) => {
    setEditingMemberId(member.id);
    setMemberForm({
      name: member.name,
      role: member.role,
      tenure: member.tenure,
      image: member.image || '',
      linkedin: member.linkedin || '',
      isCurrent: member.isCurrent,
      displayOrder: member.displayOrder ?? null,
    });
    setMemberImagePreview(member.image ? resolveImageUrl(member.image) : null);
    setMemberImageUploadError(null);
  };

  const handleMemberImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setMemberImageUploadError('Image size exceeds 10MB limit.');
      return;
    }

    const localUrl = URL.createObjectURL(file);
    setMemberImagePreview(localUrl);
    setMemberImageUploadError(null);
    setUploadingMemberImage(true);

    try {
      const formData = new FormData();
      formData.append('image', file);
      if (memberForm.name) {
        formData.append('name', memberForm.name);
      }

      const res = await api.post<{ success: boolean; url: string }>(
        '/api/members/upload-image',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      if (res.data?.url) {
        setMemberForm((s) => ({ ...s, image: res.data.url }));
      }
    } catch (err: any) {
      console.error('Member picture upload failed:', err);
      setMemberImageUploadError(
        err.response?.data?.message || 'Failed to upload image to R2 bucket.'
      );
    } finally {
      setUploadingMemberImage(false);
      e.target.value = '';
    }
  };

  const handleDeleteMember = async (id: number) => {
    if (!confirm('Delete this member?')) return;
    try {
      await api.delete(`/api/members/${id}`);
      await loadMembers();
    } catch {
      setMemberError('Failed to delete member.');
    }
  };

  // Quick toggle single member status
  const handleToggleMemberStatus = async (member: Member) => {
    const nextIsCurrent = !member.isCurrent;
    let nextTenure = member.tenure;

    if (!nextIsCurrent) {
      const batchInput = window.prompt(
        `Move "${member.name}" to Alumni.\nEnter Batch/Tenure:`,
        member.tenure?.includes('Batch') ? member.tenure : 'Batch 32'
      );
      if (batchInput === null) return; // cancelled
      nextTenure = batchInput.trim() || 'Batch 32';
    }

    try {
      setUpdatingMemberId(member.id);
      await api.put(`/api/members/${member.id}`, {
        isCurrent: nextIsCurrent,
        tenure: nextTenure,
      });
      await loadMembers();
    } catch {
      setMemberError('Failed to update member status.');
    } finally {
      setUpdatingMemberId(null);
    }
  };

  // Bulk move all current members to Alumni
  const handleBulkMoveToAlumni = async () => {
    const activeMembers = members.filter((m) => m.isCurrent);
    if (!activeMembers.length) {
      alert('No current EC members found.');
      return;
    }

    const batch = window.prompt(
      `Transition all ${activeMembers.length} current EC members to Alumni?\nEnter Alumni Batch:`,
      'Batch 32'
    );
    if (!batch) return;

    if (!confirm(`Are you sure you want to move ${activeMembers.length} members to Alumni (${batch.trim()})?`)) {
      return;
    }

    try {
      setSavingMember(true);
      await Promise.all(
        activeMembers.map((m) =>
          api.put(`/api/members/${m.id}`, {
            isCurrent: false,
            tenure: batch.trim(),
          })
        )
      );
      await loadMembers();
    } catch {
      setMemberError('Failed to transition members to Alumni.');
    } finally {
      setSavingMember(false);
    }
  };

  const handleEditProject = (project: Project) => {
    setEditingProjectId(project.id);
    setProjectForm({
      title: project.title,
      description: project.description,
      techStackText: (project.techStack || []).join(', '),
      githubLink: project.githubLink || '',
      demoLink: project.demoLink || '',
      contributorsText: (project.contributors || []).join(', '),
      imagesText: (project.images || []).join(', '),
    });
  };

  const handleDeleteProject = async (id: number) => {
    if (!confirm('Delete this project?')) return;
    try {
      await api.delete(`/api/projects/${id}`);
      await loadProjects();
    } catch {
      setProjectError('Failed to delete project.');
    }
  };

  const handleEditBlog = (blog: Blog) => {
    setEditingBlogId(blog.id);
    setBlogForm({
      title: blog.title,
      author: blog.author,
      content: blog.content,
      tagsText: (blog.tags || []).join(', '),
    });
  };

  const handleDeleteBlog = async (id: number) => {
    if (!confirm('Delete this blog post?')) return;
    try {
      await api.delete(`/api/blogs/${id}`);
      await loadBlogs();
    } catch {
      setBlogError('Failed to delete blog.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold mb-2">Admin Dashboard</h1>
        <div className="flex items-center gap-3">
          {email && (
            <span className="text-xs text-gray-600">
              Logged in as {role ? ` ${role}` : ''} Admin
            </span>
          )}
          <PixelButton label="Logout" onClick={handleLogout} />
        </div>
      </div>

      {/* Tab bar: only the tabs this role can access are shown */}
      <nav className="flex flex-wrap gap-2" aria-label="Dashboard sections">
        {allowedTabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setSearchParams({ tab })}
            className={`px-4 py-2 text-xs md:text-sm font-display border-2 border-black transition ${
              activeTab === tab
                ? 'bg-blue text-white'
                : 'bg-white text-black hover:bg-paper-2'
            }`}
          >
            {TAB_LABELS[tab]}
          </button>
        ))}
      </nav>

      {activeTab === 'waitingList' && (
      <WindowCard title="Inductions Waiting List">

        <div className="space-y-4">
          {/* Header Bar with Accordion & Quick Stats */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-paper-2 border border-black p-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-display font-bold text-gray-800">
                Applicants:
              </span>
              <span className="bg-navy text-white px-2 py-0.5 rounded font-mono font-semibold">
                Total: {waitingList.length}
              </span>
              <span className="bg-purple-600 text-white px-2 py-0.5 rounded font-mono">
                Batch 35: {waitingList.filter((w) => w.batch === 'Batch 35').length}
              </span>
              <span className="bg-emerald-600 text-white px-2 py-0.5 rounded font-mono">
                Batch 36: {waitingList.filter((w) => w.batch === 'Batch 36').length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <PixelButton
                type="button"
                label="Export CSV"
                onClick={handleExportCSV}
                disabled={!filteredWaitingList.length}
                className="bg-green-700 text-white text-[10px] py-1 px-2"
              />
              <button
                type="button"
                onClick={loadWaitingList}
                disabled={loadingWaitingList}
                className="text-xs px-2 py-1 border border-black bg-white hover:bg-gray-100 font-semibold"
              >
                {loadingWaitingList ? 'Refreshing...' : 'Refresh'}
              </button>
              <button
                type="button"
                className="text-xs font-semibold px-2 py-1 border border-black bg-white"
                onClick={() => setWaitingListOpen((v) => !v)}
              >
                {waitingListOpen ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {waitingListError && (
            <div className="p-2 bg-red-100 border border-red-400 text-red-700 text-xs rounded">
              {waitingListError}
            </div>
          )}

          {waitingListOpen && (
            <div className="space-y-3">
              {/* Search and Filters */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="flex-1">
                  <input
                    type="text"
                    value={waitingListSearch}
                    onChange={(e) => setWaitingListSearch(e.target.value)}
                    placeholder="Search by name, email, phone, or faculty..."
                    className="w-full border border-gray-400 rounded px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-black"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label htmlFor="batch-filter" className="text-xs font-semibold whitespace-nowrap">
                    Batch:
                  </label>
                  <select
                    id="batch-filter"
                    value={waitingListBatchFilter}
                    onChange={(e) =>
                      setWaitingListBatchFilter(
                        e.target.value as 'all' | 'Batch 35' | 'Batch 36'
                      )
                    }
                    className="border border-gray-400 rounded px-2 py-1.5 text-xs bg-white"
                  >
                    <option value="all">All Batches</option>
                    <option value="Batch 35">Batch 35</option>
                    <option value="Batch 36">Batch 36</option>
                  </select>
                </div>
              </div>

              {/* Table / List View */}
              {loadingWaitingList ? (
                <p className="text-xs py-4 text-center text-gray-600">
                  Loading waiting list entries...
                </p>
              ) : filteredWaitingList.length === 0 ? (
                <div className="text-center py-6 border border-dashed border-gray-300 rounded bg-gray-50 text-xs text-gray-600">
                  {waitingList.length === 0
                    ? 'No applicants have joined the waiting list yet.'
                    : 'No matching applicants found for the current search or filter.'}
                </div>
              ) : (
                <div className="overflow-x-auto border border-black shadow-sm">
                  <table className="w-full text-left text-xs border-collapse bg-white">
                    <thead>
                      <tr className="bg-navy text-white border-b border-black text-[11px]">
                        <th className="p-2 border-r border-gray-600 font-display">#</th>
                        <th className="p-2 border-r border-gray-600 font-display">Name</th>
                        <th className="p-2 border-r border-gray-600 font-display">GIKI Email</th>
                        <th className="p-2 border-r border-gray-600 font-display">Phone / WhatsApp</th>
                        <th className="p-2 border-r border-gray-600 font-display">Batch</th>
                        <th className="p-2 border-r border-gray-600 font-display">Faculty</th>
                        <th className="p-2 border-r border-gray-600 font-display">Registered</th>
                        <th className="p-2 text-center font-display">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {filteredWaitingList.map((entry, index) => (
                        <tr
                          key={entry.id}
                          className="hover:bg-blue-50/50 transition-colors text-xs"
                        >
                          <td className="p-2 text-gray-500 font-mono border-r border-gray-200">
                            {index + 1}
                          </td>
                          <td className="p-2 font-semibold text-gray-900 border-r border-gray-200 whitespace-nowrap">
                            {entry.name}
                          </td>
                          <td className="p-2 border-r border-gray-200">
                            <a
                              href={`mailto:${entry.email}`}
                              className="text-blue-600 hover:underline break-all"
                            >
                              {entry.email}
                            </a>
                          </td>
                          <td className="p-2 border-r border-gray-200 whitespace-nowrap">
                            <a
                              href={`https://wa.me/${toWhatsAppNumber(entry.phone)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-green-700 hover:underline font-mono"
                            >
                              {entry.phone}
                            </a>
                          </td>
                          <td className="p-2 border-r border-gray-200 whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[10px] font-display font-semibold ${
                                entry.batch === 'Batch 36'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-400'
                                  : 'bg-purple-100 text-purple-800 border border-purple-400'
                              }`}
                            >
                              {entry.batch}
                            </span>
                          </td>
                          <td className="p-2 border-r border-gray-200 font-medium whitespace-nowrap">
                            {entry.faculty}
                          </td>
                          <td className="p-2 border-r border-gray-200 text-gray-500 text-[11px] whitespace-nowrap">
                            {new Date(entry.createdAt).toLocaleDateString()}{' '}
                            {new Date(entry.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="p-2 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleDeleteWaitingListEntry(entry.id)}
                              className="text-red-600 hover:text-red-800 underline font-medium text-[11px]"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </WindowCard>
      )}

      {activeTab === 'events' && (
      <WindowCard title="Events Manager">

        <div className="grid gap-6 md:grid-cols-2">
          <form onSubmit={handleSubmit} className="space-y-3">
            <h2 className="font-semibold text-sm">
              {editingId ? 'Edit Event' : 'Create Event'}
            </h2>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div>
              <label className="block text-xs font-medium mb-1">Title</label>
              <input
                type="text"
                value={formState.title || ''}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, title: e.target.value }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Description
              </label>
              <textarea
                value={formState.description || ''}
                onChange={(e) =>
                  setFormState((s) => ({ ...s, description: e.target.value }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs min-h-[60px]"
                required
              />
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs font-medium mb-1">Date</label>
                <input
                  type="date"
                  value={formState.date || ''}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, date: e.target.value }))
                  }
                  className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                  required
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-medium mb-1">Type</label>
                <select
                  value={formState.type || 'upcoming'}
                  onChange={(e) =>
                    setFormState((s) => ({
                      ...s,
                      type: e.target.value as Event['type'],
                    }))
                  }
                  className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="past">Past</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Registration Link (optional)
              </label>
              <input
                type="url"
                value={formState.registrationLink || ''}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    registrationLink: e.target.value,
                  }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
              />
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs font-medium mb-1">
                  Location (optional)
                </label>
                <input
                  type="text"
                  value={formState.location || ''}
                  onChange={(e) =>
                    setFormState((s) => ({
                      ...s,
                      location: e.target.value,
                    }))
                  }
                  className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                  placeholder="GIKI Auditorium"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-medium mb-1">
                  Slug (optional)
                </label>
                <input
                  type="text"
                  value={formState.slug || ''}
                  onChange={(e) =>
                    setFormState((s) => ({
                      ...s,
                      slug: e.target.value,
                    }))
                  }
                  className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                  placeholder="micathon-2026"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={Boolean(formState.featured)}
                onChange={(e) =>
                  setFormState((s) => ({
                    ...s,
                    featured: e.target.checked,
                  }))
                }
              />
              Featured on home (only one at a time)
            </label>
            <div>
              <label className="block text-xs font-medium mb-1">
                Event Photos (optional, comma-separated URLs)
              </label>
              <input
                type="text"
                value={imagesText}
                onChange={(e) => setImagesText(e.target.value)}
                placeholder="https://..., https://..."
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
              />
            </div>
            <div className="flex gap-2">
              <PixelButton
                type="submit"
                label={saving ? 'Saving...' : editingId ? 'Update' : 'Create'}
                className="justify-center flex-1"
                disabled={saving}
              />
              {editingId && (
                <PixelButton
                  type="button"
                  label="Cancel"
                  className="justify-center flex-1 bg-gray-300 text-black"
                  onClick={resetForm}
                />
              )}
            </div>
          </form>

          <div className="space-y-2">
            <button
              type="button"
              className="w-full flex items-center justify-between text-xs font-semibold bg-paper-2 border border-black px-2 py-1"
              onClick={() => setEventsListOpen((v) => !v)}
            >
              <span>Existing Events</span>
              <span className="text-[10px]">{eventsListOpen ? 'Hide' : 'Show'}</span>
            </button>

            {eventsListOpen && (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {loadingEvents && <p className="text-xs">Loading events...</p>}
                {!loadingEvents && !events.length && (
                  <p className="text-xs text-gray-600">No events yet.</p>
                )}
                {!loadingEvents &&
                  events.map((event) => (
                    <div
                      key={event.id}
                      className="flex items-start justify-between gap-2 border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                    >
                      <div>
                        <p className="font-semibold">
                          {event.title}
                          {event.featured ? ' ★' : ''}
                        </p>
                        <p className="text-gray-600">
                          {new Date(event.date).toLocaleDateString()} •{' '}
                          {event.type}
                          {event.slug ? ` • /${event.slug}` : ''}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          className="underline text-blue-600"
                          onClick={() => handleEdit(event)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="underline text-red-600"
                          onClick={() => handleDelete(event.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </WindowCard>
      )}

      {activeTab === 'podcasts' && (
      <WindowCard title="Logikal Podcast Manager">
        <div className="grid gap-6 md:grid-cols-2">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingPodcast(true);
              setPodcastError(null);
              try {
                const payload = {
                  title: podcastForm.title || '',
                  description: podcastForm.description || '',
                  youtubeLink: podcastForm.youtubeLink || '',
                  guest: podcastForm.guest || '',
                  date:
                    podcastForm.date ||
                    new Date().toISOString().slice(0, 10),
                };
                if (editingPodcastId !== null) {
                  await api.put(
                    `/api/podcasts/${editingPodcastId}`,
                    payload
                  );
                } else {
                  await api.post('/api/podcasts', payload);
                }
                await loadPodcasts();
                setPodcastForm({
                  title: '',
                  description: '',
                  youtubeLink: '',
                  guest: '',
                  date: '',
                });
                setEditingPodcastId(null);
              } catch {
                setPodcastError('Failed to save podcast.');
              } finally {
                setSavingPodcast(false);
              }
            }}
            className="space-y-3"
          >
            <h2 className="font-semibold text-sm">
              {editingPodcastId ? 'Edit Episode' : 'Create Episode'}
            </h2>
            {podcastError && (
              <p className="text-xs text-red-600">{podcastError}</p>
            )}
            <div>
              <label className="block text-xs font-medium mb-1">Title</label>
              <input
                type="text"
                value={podcastForm.title || ''}
                onChange={(e) =>
                  setPodcastForm((s) => ({ ...s, title: e.target.value }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Guest</label>
              <input
                type="text"
                value={podcastForm.guest || ''}
                onChange={(e) =>
                  setPodcastForm((s) => ({ ...s, guest: e.target.value }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                required
              />
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs font-medium mb-1">Date</label>
                <input
                  type="date"
                  value={podcastForm.date || ''}
                  onChange={(e) =>
                    setPodcastForm((s) => ({ ...s, date: e.target.value }))
                  }
                  className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                  required
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-medium mb-1">
                  YouTube URL
                </label>
                <input
                  type="url"
                  value={podcastForm.youtubeLink || ''}
                  onChange={(e) =>
                    setPodcastForm((s) => ({
                      ...s,
                      youtubeLink: e.target.value,
                    }))
                  }
                  className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Description
              </label>
              <textarea
                value={podcastForm.description || ''}
                onChange={(e) =>
                  setPodcastForm((s) => ({
                    ...s,
                    description: e.target.value,
                  }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs min-h-[60px]"
                required
              />
            </div>
            <div className="flex gap-2">
              <PixelButton
                type="submit"
                label={
                  savingPodcast
                    ? 'Saving...'
                    : editingPodcastId
                    ? 'Update'
                    : 'Create'
                }
                className="justify-center flex-1"
                disabled={savingPodcast}
              />
              {editingPodcastId && (
                <PixelButton
                  type="button"
                  label="Cancel"
                  className="justify-center flex-1 bg-gray-300 text-black"
                  onClick={() => {
                    setEditingPodcastId(null);
                    setPodcastForm({
                      title: '',
                      description: '',
                      youtubeLink: '',
                      guest: '',
                      date: '',
                    });
                  }}
                />
              )}
            </div>
          </form>

          <div className="space-y-2">
            <button
              type="button"
              className="w-full flex items-center justify-between text-xs font-semibold bg-paper-2 border border-black px-2 py-1"
              onClick={() => setEpisodesListOpen((v) => !v)}
            >
              <span>Episodes</span>
              <span className="text-[10px]">
                {episodesListOpen ? 'Hide' : 'Show'}
              </span>
            </button>

            {episodesListOpen && (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {loadingPodcasts && <p className="text-xs">Loading episodes...</p>}
                {!loadingPodcasts && !podcasts.length && (
                  <p className="text-xs text-gray-600">No episodes yet.</p>
                )}
                {!loadingPodcasts &&
                  podcasts.map((episode) => (
                    <div
                      key={episode.id}
                      className="flex items-start justify-between gap-2 border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                    >
                      <div>
                        <p className="font-semibold">{episode.title}</p>
                        <p className="text-gray-600">
                          {new Date(episode.date).toLocaleDateString()} •{' '}
                          {episode.guest}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          className="underline text-blue-600"
                          onClick={() => {
                            setEditingPodcastId(episode.id);
                            setPodcastForm({
                              title: episode.title,
                              description: episode.description,
                              youtubeLink: episode.youtubeLink,
                              guest: episode.guest,
                              date: episode.date.slice(0, 10),
                            });
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="underline text-red-600"
                          onClick={async () => {
                            if (!confirm('Delete this episode?')) return;
                            try {
                              await api.delete(`/api/podcasts/${episode.id}`);
                              await loadPodcasts();
                            } catch {
                              setPodcastError('Failed to delete podcast.');
                            }
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </WindowCard>
      )}

      {activeTab === 'members' && (
      <WindowCard title="Members Manager">
        <div className="grid gap-6 md:grid-cols-2">
          <form onSubmit={handleMemberSubmit} className="space-y-3">
            <h2 className="font-semibold text-sm">
              {editingMemberId ? 'Edit Member' : 'Create Member'}
            </h2>
            {memberError && <p className="text-xs text-red-600">{memberError}</p>}

            <div>
              <label className="block text-xs font-medium mb-1">Name</label>
              <input
                type="text"
                value={memberForm.name || ''}
                onChange={(e) =>
                  setMemberForm((s) => ({ ...s, name: e.target.value }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Role</label>
              <input
                type="text"
                value={memberForm.role || ''}
                onChange={(e) =>
                  setMemberForm((s) => ({ ...s, role: e.target.value }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Tenure</label>
              <input
                type="text"
                value={memberForm.tenure || ''}
                onChange={(e) =>
                  setMemberForm((s) => ({ ...s, tenure: e.target.value }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Display Order (optional, smaller = higher)
              </label>
              <input
                type="number"
                inputMode="numeric"
                value={memberForm.displayOrder ?? ''}
                onChange={(e) => {
                  const raw = e.target.value;
                  setMemberForm((s) => ({
                    ...s,
                    displayOrder: raw === '' ? null : Number(raw),
                  }));
                }}
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                placeholder="1"
                min={0}
              />
            </div>

            {/* Member Picture Upload (R2 Cloudflare) & Preview */}
            <div className="border border-gray-300 p-2.5 rounded bg-gray-50 space-y-2">
              <label className="block text-xs font-semibold text-gray-800">
                Member Picture (Cloudflare R2)
              </label>

              {/* Preview & Upload Controls */}
              <div className="flex items-center gap-3">
                {memberImagePreview || memberForm.image ? (
                  <div className="relative group flex-shrink-0">
                    <img
                      src={memberImagePreview || resolveImageUrl(memberForm.image)}
                      alt="Member Preview"
                      className="w-16 h-16 rounded object-cover border border-black shadow-[2px_2px_0px_rgba(0,0,0,1)] bg-white"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                    {uploadingMemberImage && (
                      <div className="absolute inset-0 bg-black/60 rounded flex items-center justify-center text-[10px] text-white font-medium">
                        Uploading...
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="w-16 h-16 rounded border border-dashed border-gray-400 bg-white flex flex-col items-center justify-center text-gray-400 text-[10px] flex-shrink-0">
                    <span>No Photo</span>
                  </div>
                )}

                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="cursor-pointer inline-flex items-center gap-1 text-xs bg-white hover:bg-gray-100 border border-black px-2.5 py-1 shadow-[1px_1px_0px_rgba(0,0,0,1)] font-medium">
                      <span>📁 {uploadingMemberImage ? 'Uploading to R2...' : 'Upload Picture'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        disabled={uploadingMemberImage}
                        onChange={handleMemberImageUpload}
                        className="hidden"
                      />
                    </label>

                    {(memberImagePreview || memberForm.image) && (
                      <button
                        type="button"
                        onClick={() => {
                          setMemberForm((s) => ({ ...s, image: '' }));
                          setMemberImagePreview(null);
                        }}
                        className="text-[11px] text-red-600 hover:underline"
                        disabled={uploadingMemberImage}
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  {memberForm.image && memberForm.image.includes('r2.dev') && (
                    <p className="text-[10px] text-emerald-700 font-medium">
                      ✓ Uploaded to R2 Bucket
                    </p>
                  )}

                  {memberImageUploadError && (
                    <p className="text-[10px] text-red-600">{memberImageUploadError}</p>
                  )}
                  <p className="text-[10px] text-gray-500">
                    PNG, JPG, WEBP up to 10MB. Automatically uploaded to Cloudflare R2.
                  </p>
                </div>
              </div>

              {/* Collapsible custom URL option */}
              <div className="pt-1 border-t border-gray-200">
                <details className="text-[11px] text-gray-600 cursor-pointer">
                  <summary className="hover:text-black">Or specify custom Image URL directly</summary>
                  <div className="mt-1.5">
                    <input
                      type="url"
                      value={memberForm.image || ''}
                      onChange={(e) => {
                        setMemberForm((s) => ({ ...s, image: e.target.value }));
                        setMemberImagePreview(e.target.value ? resolveImageUrl(e.target.value) : null);
                      }}
                      placeholder="https://..."
                      className="w-full border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                    />
                  </div>
                </details>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                LinkedIn URL (optional)
              </label>
              <input
                type="url"
                value={memberForm.linkedin || ''}
                onChange={(e) =>
                  setMemberForm((s) => ({ ...s, linkedin: e.target.value }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
              />
            </div>

            {/* Status Selection: Current EC vs Alumni */}
            <div className="border border-gray-300 p-2 rounded bg-gray-50 space-y-2">
              <label className="block text-xs font-semibold">Council Status</label>
              <div className="flex items-center gap-4 text-xs">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="memberStatus"
                    checked={memberForm.isCurrent === true}
                    onChange={() => setMemberForm((s) => ({ ...s, isCurrent: true }))}
                  />
                  <span>Current EC</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="radio"
                    name="memberStatus"
                    checked={memberForm.isCurrent === false}
                    onChange={() =>
                      setMemberForm((s) => ({
                        ...s,
                        isCurrent: false,
                        tenure: s.tenure || 'Batch 32',
                      }))
                    }
                  />
                  <span>Alumni</span>
                </label>
              </div>

              {!memberForm.isCurrent && (
                <div className="flex items-center gap-1 mt-1 text-[11px] text-gray-600">
                  <span>Quick Batch:</span>
                  {['Batch 32', 'Batch 31', 'Batch 30'].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setMemberForm((s) => ({ ...s, tenure: b }))}
                      className="px-1.5 py-0.5 border border-gray-400 rounded bg-white hover:bg-gray-100 text-[10px]"
                    >
                      {b}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <PixelButton
                type="submit"
                label={savingMember ? 'Saving...' : editingMemberId ? 'Update' : 'Create'}
                className="justify-center flex-1"
                disabled={savingMember}
              />
              {editingMemberId && (
                <PixelButton
                  type="button"
                  label="Cancel"
                  className="justify-center flex-1 bg-gray-300 text-black"
                  onClick={resetMemberForm}
                />
              )}
            </div>
          </form>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                className="flex-1 flex items-center justify-between text-xs font-semibold bg-paper-2 border border-black px-2 py-1"
                onClick={() => setMembersListOpen((v) => !v)}
              >
                <span>Existing Members ({members.length})</span>
                <span className="text-[10px]">{membersListOpen ? 'Hide' : 'Show'}</span>
              </button>
              <button
                type="button"
                onClick={handleBulkMoveToAlumni}
                disabled={savingMember || !members.some((m) => m.isCurrent)}
                className="text-[11px] px-2 py-1 bg-amber-100 border border-black hover:bg-amber-200 disabled:opacity-50 whitespace-nowrap"
                title="Transition all current active members to Alumni"
              >
                Batch Transition to Alumni
              </button>
            </div>

            {membersListOpen && (
              <div className="space-y-2">
                {/* Search Member */}
                <div className="relative">
                  <input
                    type="text"
                    value={memberSearchQuery}
                    onChange={(e) => setMemberSearchQuery(e.target.value)}
                    placeholder="Search member by name, role, batch..."
                    className="w-full pl-6 pr-6 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:border-black"
                  />
                  <span className="absolute left-1.5 top-1/2 -translate-y-1/2 text-gray-400 text-[10px]">
                    🔍
                  </span>
                  {memberSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setMemberSearchQuery('')}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black text-xs"
                      aria-label="Clear member search"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-1 text-[11px]">
                  <span className="text-gray-600">Filter:</span>
                  {(['all', 'current', 'alumni'] as const).map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setMemberFilter(filter)}
                      className={`px-2 py-0.5 border text-xs capitalize ${
                        memberFilter === filter
                          ? 'bg-black text-white border-black font-semibold'
                          : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100'
                      }`}
                    >
                      {filter === 'all'
                        ? `All (${members.length})`
                        : filter === 'current'
                        ? `Current EC (${members.filter((m) => m.isCurrent).length})`
                        : `Alumni (${members.filter((m) => !m.isCurrent).length})`}
                    </button>
                  ))}
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {loadingMembers && <p className="text-xs">Loading members...</p>}
                  {!loadingMembers && !members.length && (
                    <p className="text-xs text-gray-600">No members yet.</p>
                  )}
                  {!loadingMembers &&
                    (() => {
                      const filtered = members.filter((member) => {
                        if (memberFilter === 'current' && !member.isCurrent) return false;
                        if (memberFilter === 'alumni' && member.isCurrent) return false;
                        if (memberSearchQuery.trim()) {
                          const q = memberSearchQuery.trim().toLowerCase();
                          const matches =
                            member.name.toLowerCase().includes(q) ||
                            member.role.toLowerCase().includes(q) ||
                            (member.tenure ? member.tenure.toLowerCase().includes(q) : false);
                          if (!matches) return false;
                        }
                        return true;
                      });

                      if (members.length > 0 && filtered.length === 0) {
                        return (
                          <p className="text-xs text-gray-500 py-3 text-center">
                            No members match &quot;{memberSearchQuery.trim()}&quot;.
                          </p>
                        );
                      }

                      return filtered.map((member) => (
                        <div
                          key={member.id}
                          className="flex items-start justify-between gap-2 border border-gray-300 rounded px-2 py-1.5 text-xs bg-white hover:bg-gray-50"
                        >
                          <div className="flex items-start gap-2.5">
                            {member.image ? (
                              <img
                                src={resolveImageUrl(member.image)}
                                alt={member.name}
                                className="w-10 h-10 rounded object-cover border border-gray-400 bg-gray-100 flex-shrink-0"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).style.display = 'none';
                                }}
                              />
                            ) : (
                              <div className="w-10 h-10 rounded border border-dashed border-gray-300 bg-gray-100 flex items-center justify-center text-[9px] text-gray-400 flex-shrink-0">
                                No pic
                              </div>
                            )}
                            <div>
                              <div className="flex items-center gap-1.5">
                                <p className="font-semibold">{member.name}</p>
                                <span
                                  className={`text-[10px] px-1.5 py-0.2 rounded font-medium ${
                                    member.isCurrent
                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                      : 'bg-purple-100 text-purple-800 border border-purple-300'
                                  }`}
                                >
                                  {member.isCurrent ? 'Current EC' : 'Alumni'}
                                </span>
                              </div>
                              <p className="text-gray-600 text-[11px]">
                                {member.role} • {member.tenure}
                              </p>
                              <p className="text-[10px] text-gray-400">
                                Order: {member.displayOrder ?? '—'}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1">
                            <button
                              type="button"
                              disabled={updatingMemberId === member.id}
                              onClick={() => handleToggleMemberStatus(member)}
                              className={`text-[11px] px-1.5 py-0.5 border rounded ${
                                member.isCurrent
                                  ? 'border-purple-600 text-purple-700 bg-purple-50 hover:bg-purple-100'
                                  : 'border-emerald-600 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                              }`}
                            >
                              {updatingMemberId === member.id
                                ? 'Updating...'
                                : member.isCurrent
                                ? 'Move to Alumni →'
                                : 'Make Current EC'}
                            </button>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                className="underline text-blue-600 text-[11px]"
                                onClick={() => handleEditMember(member)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="underline text-red-600 text-[11px]"
                                onClick={() => handleDeleteMember(member.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ));
                    })()}
                </div>
              </div>
            )}
          </div>
        </div>
      </WindowCard>
      )}

      {activeTab === 'projects' && (
      <WindowCard title="Projects Manager">
        <div className="grid gap-6 md:grid-cols-2">
          <form onSubmit={handleProjectSubmit} className="space-y-3">
            <h2 className="font-semibold text-sm">
              {editingProjectId ? 'Edit Project' : 'Create Project'}
            </h2>
            {projectError && <p className="text-xs text-red-600">{projectError}</p>}

            <div>
              <label className="block text-xs font-medium mb-1">Title</label>
              <input
                type="text"
                value={projectForm.title}
                onChange={(e) =>
                  setProjectForm((s) => ({ ...s, title: e.target.value }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Description
              </label>
              <textarea
                value={projectForm.description}
                onChange={(e) =>
                  setProjectForm((s) => ({ ...s, description: e.target.value }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs min-h-[60px]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Tech Stack (comma-separated)
              </label>
              <input
                type="text"
                value={projectForm.techStackText}
                onChange={(e) =>
                  setProjectForm((s) => ({
                    ...s,
                    techStackText: e.target.value,
                  }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Contributors (comma-separated)
              </label>
              <input
                type="text"
                value={projectForm.contributorsText}
                onChange={(e) =>
                  setProjectForm((s) => ({
                    ...s,
                    contributorsText: e.target.value,
                  }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                GitHub Link (optional)
              </label>
              <input
                type="url"
                value={projectForm.githubLink}
                onChange={(e) =>
                  setProjectForm((s) => ({ ...s, githubLink: e.target.value }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Demo Link (optional)
              </label>
              <input
                type="url"
                value={projectForm.demoLink}
                onChange={(e) =>
                  setProjectForm((s) => ({ ...s, demoLink: e.target.value }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Project Photos (optional, comma-separated URLs)
              </label>
              <input
                type="text"
                value={projectForm.imagesText}
                onChange={(e) =>
                  setProjectForm((s) => ({ ...s, imagesText: e.target.value }))
                }
                placeholder="https://..., https://..."
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
              />
            </div>

            <div className="flex gap-2">
              <PixelButton
                type="submit"
                label={savingProject ? 'Saving...' : editingProjectId ? 'Update' : 'Create'}
                className="justify-center flex-1"
                disabled={savingProject}
              />
              {editingProjectId && (
                <PixelButton
                  type="button"
                  label="Cancel"
                  className="justify-center flex-1 bg-gray-300 text-black"
                  onClick={resetProjectForm}
                />
              )}
            </div>
          </form>

          <div className="space-y-2">
            <button
              type="button"
              className="w-full flex items-center justify-between text-xs font-semibold bg-paper-2 border border-black px-2 py-1"
              onClick={() => setProjectsListOpen((v) => !v)}
            >
              <span>Existing Projects</span>
              <span className="text-[10px]">
                {projectsListOpen ? 'Hide' : 'Show'}
              </span>
            </button>

            {projectsListOpen && (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {loadingProjects && (
                  <p className="text-xs">Loading projects...</p>
                )}
                {!loadingProjects && !projects.length && (
                  <p className="text-xs text-gray-600">No projects yet.</p>
                )}
                {!loadingProjects &&
                  projects.map((project) => (
                    <div
                      key={project.id}
                      className="flex items-start justify-between gap-2 border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                    >
                      <div>
                        <p className="font-semibold">{project.title}</p>
                        <p className="text-gray-600">
                          Tech: {project.techStack?.join(', ') || '—'}
                        </p>
                        <p className="text-[10px] mt-1">
                          Contributors: {project.contributors?.join(', ') || '—'}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          className="underline text-blue-600"
                          onClick={() => handleEditProject(project)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="underline text-red-600"
                          onClick={() => handleDeleteProject(project.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </WindowCard>
      )}

      {activeTab === 'partners' && (
        <WindowCard title="Partners Manager">
          <div className="grid gap-6 md:grid-cols-2">
            <form onSubmit={handleCollaborationSubmit} className="space-y-3">
              <h2 className="font-semibold text-sm">
                {editingCollaborationId !== null ? 'Edit Partner' : 'Add Partner'}
              </h2>
              {collaborationError && (
                <p className="text-xs text-red-600">{collaborationError}</p>
              )}

              <div>
                <label className="block text-xs font-medium mb-1">Name</label>
                <input
                  type="text"
                  value={collaborationForm.name}
                  onChange={(e) =>
                    setCollaborationForm((current) => ({
                      ...current,
                      name: e.target.value,
                    }))
                  }
                  className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Description (optional)
                </label>
                <textarea
                  value={collaborationForm.description}
                  onChange={(e) =>
                    setCollaborationForm((current) => ({
                      ...current,
                      description: e.target.value,
                    }))
                  }
                  className="w-full border border-gray-300 rounded px-2 py-1 text-xs min-h-[60px]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Logo URL (optional)
                </label>
                <input
                  type="url"
                  value={collaborationForm.logoUrl}
                  onChange={(e) =>
                    setCollaborationForm((current) => ({
                      ...current,
                      logoUrl: e.target.value,
                    }))
                  }
                  placeholder="https://example.com/logo.png"
                  className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Gallery image URLs (optional, comma-separated)
                </label>
                <input
                  type="text"
                  value={collaborationForm.imagesText}
                  onChange={(e) =>
                    setCollaborationForm((current) => ({
                      ...current,
                      imagesText: e.target.value,
                    }))
                  }
                  placeholder="https://example.com/image-1.jpg, https://example.com/image-2.jpg"
                  className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Partnered events (optional, comma-separated)
                </label>
                <input
                  type="text"
                  value={collaborationForm.partneredEventsText}
                  onChange={(e) =>
                    setCollaborationForm((current) => ({
                      ...current,
                      partneredEventsText: e.target.value,
                    }))
                  }
                  placeholder="Event one, Event two"
                  className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Website URL (optional)
                </label>
                <input
                  type="url"
                  value={collaborationForm.websiteUrl}
                  onChange={(e) =>
                    setCollaborationForm((current) => ({
                      ...current,
                      websiteUrl: e.target.value,
                    }))
                  }
                  placeholder="https://example.com"
                  className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                />
              </div>

              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-medium mb-1">
                    Collaboration date (optional)
                  </label>
                  <input
                    type="date"
                    value={collaborationForm.date}
                    onChange={(e) =>
                      setCollaborationForm((current) => ({
                        ...current,
                        date: e.target.value,
                      }))
                    }
                    className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                  />
                </div>
                <div className="w-24">
                  <label className="block text-xs font-medium mb-1">
                    Display order
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={collaborationForm.displayOrder}
                    onChange={(e) =>
                      setCollaborationForm((current) => ({
                        ...current,
                        displayOrder: e.target.value,
                      }))
                    }
                    className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <PixelButton
                  type="submit"
                  label={
                    savingCollaboration
                      ? 'Saving...'
                      : editingCollaborationId !== null
                        ? 'Update'
                        : 'Add Partner'
                  }
                  className="justify-center flex-1"
                  disabled={savingCollaboration}
                />
                {editingCollaborationId !== null && (
                  <PixelButton
                    type="button"
                    label="Cancel"
                    className="justify-center flex-1 bg-gray-300 text-black"
                    onClick={resetCollaborationForm}
                  />
                )}
              </div>
            </form>

            <div className="space-y-2">
              <button
                type="button"
                className="w-full flex items-center justify-between text-xs font-semibold bg-paper-2 border border-black px-2 py-1"
                onClick={() =>
                  setCollaborationsListOpen((current) => !current)
                }
              >
                <span>Existing Partners</span>
                <span className="text-[10px]">
                  {collaborationsListOpen ? 'Hide' : 'Show'}
                </span>
              </button>
              <button
                type="button"
                onClick={loadCollaborations}
                disabled={loadingCollaborations}
                className="text-xs px-2 py-1 border border-black bg-white hover:bg-gray-100 font-semibold"
              >
                {loadingCollaborations ? 'Refreshing...' : 'Refresh'}
              </button>

              {collaborationsListOpen && (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {loadingCollaborations && (
                    <p className="text-xs">Loading partners...</p>
                  )}
                  {!loadingCollaborations && !collaborations.length && (
                    <p className="text-xs text-gray-600">No partners yet.</p>
                  )}
                  {!loadingCollaborations &&
                    collaborations.map((collaboration) => (
                      <div
                        key={collaboration.id}
                        className="flex items-start justify-between gap-2 border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                      >
                        <div className="flex min-w-0 items-start gap-2">
                          {collaboration.logoUrl && (
                            <img
                              src={resolveImageUrl(collaboration.logoUrl)}
                              alt=""
                              className="h-10 w-10 rounded border border-gray-300 object-contain"
                              onError={(e) => {
                                e.currentTarget.hidden = true;
                              }}
                            />
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold">{collaboration.name}</p>
                            {collaboration.images?.length > 0 && (
                              <p className="text-[10px] text-gray-600">
                                {collaboration.images.length} gallery images
                              </p>
                            )}
                            {collaboration.date && (
                              <p className="text-gray-600">
                                {new Date(collaboration.date).toLocaleDateString()}
                              </p>
                            )}
                            {collaboration.websiteUrl && (
                              <p className="truncate text-[10px] text-gray-600">
                                {collaboration.websiteUrl}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col gap-1">
                          <button
                            type="button"
                            className="underline text-blue-600"
                            onClick={() =>
                              handleEditCollaboration(collaboration)
                            }
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="underline text-red-600"
                            onClick={() =>
                              handleDeleteCollaboration(collaboration.id)
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </WindowCard>
      )}

      {activeTab === 'blogs' && (
      <WindowCard title="Blogs Manager">
        <div className="grid gap-6 md:grid-cols-2">
          <form onSubmit={handleBlogSubmit} className="space-y-3">
            <h2 className="font-semibold text-sm">
              {editingBlogId ? 'Edit Blog' : 'Create Blog'}
            </h2>
            {blogError && <p className="text-xs text-red-600">{blogError}</p>}

            <div>
              <label className="block text-xs font-medium mb-1">Title</label>
              <input
                type="text"
                value={blogForm.title}
                onChange={(e) =>
                  setBlogForm((s) => ({ ...s, title: e.target.value }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Author</label>
              <input
                type="text"
                value={blogForm.author}
                onChange={(e) =>
                  setBlogForm((s) => ({ ...s, author: e.target.value }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={blogForm.tagsText}
                onChange={(e) =>
                  setBlogForm((s) => ({ ...s, tagsText: e.target.value }))
                }
                className="w-full border border-gray-300 rounded px-2 py-1 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Content</label>
              <div className="bg-white border border-black">
                <ReactQuill
                  theme="snow"
                  value={blogForm.content}
                  onChange={(value) =>
                    setBlogForm((s) => ({ ...s, content: value }))
                  }
                  className="min-h-[180px]"
                  modules={{
                    toolbar: [
                      [{ header: [1, 2, 3, false] }],
                      ['bold', 'italic', 'underline'],
                      [{ list: 'ordered' }, { list: 'bullet' }],
                      ['link'],
                      ['clean'],
                    ],
                  }}
                />
              </div>
            </div>

            <div className="flex gap-2">
              <PixelButton
                type="submit"
                label={savingBlog ? 'Saving...' : editingBlogId ? 'Update' : 'Create'}
                className="justify-center flex-1"
                disabled={savingBlog}
              />
              {editingBlogId && (
                <PixelButton
                  type="button"
                  label="Cancel"
                  className="justify-center flex-1 bg-gray-300 text-black"
                  onClick={resetBlogForm}
                />
              )}
            </div>
          </form>

          <div className="space-y-2">
            <div className="space-y-2">
              <p className="text-xs font-semibold bg-yellow border border-black px-2 py-1">
                Pending submissions ({pendingBlogs.length})
              </p>
              {loadingPendingBlogs && <p className="text-xs">Loading submissions...</p>}
              {!loadingPendingBlogs && !pendingBlogs.length && (
                <p className="text-xs text-gray-600">No posts waiting for review.</p>
              )}
              {!loadingPendingBlogs && pendingBlogs.length > 0 && (
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {pendingBlogs.map((blog) => {
                    const text = blog.content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
                    const busy = reviewingBlogId === blog.id;
                    return (
                      <div
                        key={blog.id}
                        className="border border-gray-300 rounded px-2 py-1 text-xs bg-white space-y-1"
                      >
                        <p className="font-semibold">{blog.title}</p>
                        <p className="text-gray-600">
                          {blog.author}
                          {blog.submitterEmail ? ` · ${blog.submitterEmail}` : ''}
                        </p>
                        <p className="text-[10px] text-gray-500">
                          Submitted {new Date(blog.createdAt).toLocaleString()}
                        </p>
                        <p>{text.length > 240 ? `${text.slice(0, 240)}...` : text}</p>
                        <div className="flex gap-3 pt-1">
                          <button
                            type="button"
                            className="underline text-green-700 disabled:opacity-50"
                            disabled={busy}
                            onClick={() => handleReviewBlog(blog.id, 'approve')}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="underline text-blue-600"
                            disabled={busy}
                            onClick={() => handleEditBlog(blog)}
                          >
                            Edit first
                          </button>
                          <button
                            type="button"
                            className="underline text-red-600 disabled:opacity-50"
                            disabled={busy}
                            onClick={() => handleReviewBlog(blog.id, 'reject')}
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              className="w-full flex items-center justify-between text-xs font-semibold bg-paper-2 border border-black px-2 py-1"
              onClick={() => setBlogsListOpen((v) => !v)}
            >
              <span>Existing Blogs</span>
              <span className="text-[10px]">{blogsListOpen ? 'Hide' : 'Show'}</span>
            </button>

            {blogsListOpen && (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {loadingBlogs && <p className="text-xs">Loading blogs...</p>}
                {!loadingBlogs && !blogs.length && (
                  <p className="text-xs text-gray-600">No blogs yet.</p>
                )}
                {!loadingBlogs &&
                  blogs.map((blog) => (
                    <div
                      key={blog.id}
                      className="flex items-start justify-between gap-2 border border-gray-300 rounded px-2 py-1 text-xs bg-white"
                    >
                      <div>
                        <p className="font-semibold">{blog.title}</p>
                        <p className="text-gray-600">
                          {blog.author}
                        </p>
                        {blog.tags && blog.tags.length > 0 && (
                          <p className="text-[10px] mt-1">
                            Tags: {blog.tags.slice(0, 3).join(', ')}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          className="underline text-blue-600"
                          onClick={() => handleEditBlog(blog)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="underline text-red-600"
                          onClick={() => handleDeleteBlog(blog.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </WindowCard>
      )}
    </div>
  );
};

export default Dashboard;

