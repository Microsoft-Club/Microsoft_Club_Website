import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import ReactQuill from 'react-quill';
import WindowCard from '../components/WindowCard';
import PixelButton from '../components/PixelButton';
import Seo from '../components/Seo';
import { api } from '../services/api';

import 'react-quill/dist/quill.snow.css';

const emptyForm = {
  author: '',
  submitterEmail: '',
  title: '',
  tagsText: '',
  content: '',
  linkedinUrl: '',
  instagramUrl: '',
};

const inputClass = 'w-full border border-gray-300 rounded px-2 py-1 text-sm';

const SubmitBlog = () => {
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const set = (field: keyof typeof emptyForm) => (value: string) =>
    setForm((s) => ({ ...s, [field]: value }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.content.replace(/<[^>]*>/g, '').trim()) {
      setError('Please write your post before submitting.');
      return;
    }

    const data = new FormData();
    data.append('author', form.author);
    data.append('submitterEmail', form.submitterEmail);
    data.append('title', form.title);
    data.append('content', form.content);
    data.append('tags', form.tagsText);
    if (form.linkedinUrl.trim()) data.append('linkedinUrl', form.linkedinUrl.trim());
    if (form.instagramUrl.trim()) data.append('instagramUrl', form.instagramUrl.trim());
    if (photo) data.append('image', photo);

    setSubmitting(true);
    try {
      const res = await api.post<{ message: string }>('/api/blogs/submit', data);
      setDone(res.data.message);
      setForm(emptyForm);
      setPhoto(null);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(message || 'Could not submit your post. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <Seo
        title="Submit a Blog"
        description="Write a blog post for Microsoft Club GIKI. Posts go live once an admin approves them."
        path="/blogs/submit"
      />
      <h1 className="font-display text-sm md:text-base mb-2">Submit a Blog</h1>

      <WindowCard title="New blog post">
        {done ? (
          <div className="space-y-3">
            <p className="text-sm">{done}</p>
            <div className="flex gap-3 text-sm">
              <button type="button" className="underline font-semibold" onClick={() => setDone(null)}>
                Submit another post
              </button>
              <Link to="/blogs" className="underline font-semibold">
                Back to blogs
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <p className="text-xs text-gray-700">
              Your post stays private until a club admin reviews and approves it.
            </p>
            {error && <p className="text-xs text-red-600">{error}</p>}

            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium mb-1" htmlFor="sb-author">Your name</label>
                <input id="sb-author" type="text" required maxLength={100} value={form.author}
                  onChange={(e) => set('author')(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" htmlFor="sb-email">
                  Email (only admins see this)
                </label>
                <input id="sb-email" type="email" required value={form.submitterEmail}
                  onChange={(e) => set('submitterEmail')(e.target.value)} className={inputClass} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1" htmlFor="sb-title">Title</label>
              <input id="sb-title" type="text" required maxLength={200} value={form.title}
                onChange={(e) => set('title')(e.target.value)} className={inputClass} />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1" htmlFor="sb-tags">Tags (comma-separated)</label>
              <input id="sb-tags" type="text" value={form.tagsText}
                onChange={(e) => set('tagsText')(e.target.value)} className={inputClass} />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Your post</label>
              <div className="bg-white border border-black">
                <ReactQuill
                  theme="snow"
                  value={form.content}
                  onChange={set('content')}
                  className="min-h-[220px]"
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

            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium mb-1" htmlFor="sb-linkedin">LinkedIn profile (optional)</label>
                <input id="sb-linkedin" type="url" placeholder="https://www.linkedin.com/in/..." value={form.linkedinUrl}
                  onChange={(e) => set('linkedinUrl')(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1" htmlFor="sb-instagram">Instagram profile (optional)</label>
                <input id="sb-instagram" type="url" placeholder="https://www.instagram.com/..." value={form.instagramUrl}
                  onChange={(e) => set('instagramUrl')(e.target.value)} className={inputClass} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1" htmlFor="sb-photo">Your photo (optional, max 10MB)</label>
              <input id="sb-photo" type="file" accept="image/*"
                onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} className="text-xs" />
            </div>

            <PixelButton
              type="submit"
              label={submitting ? 'Submitting...' : 'Submit for review'}
              disabled={submitting}
            />
          </form>
        )}
      </WindowCard>
    </div>
  );
};

export default SubmitBlog;
