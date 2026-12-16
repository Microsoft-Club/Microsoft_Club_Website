import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import WindowCard from '../components/WindowCard';
import Seo from '../components/Seo';
import { api } from '../services/api';
import type { Blog } from '../services/api';
import { resolveImageUrl } from '../utils/image';
import { socialProfileUrl } from '../utils/url';

const ALLOWED_BLOG_TAGS = new Set([
  'p',
  'br',
  'strong',
  'em',
  'u',
  's',
  'ol',
  'ul',
  'li',
  'h1',
  'h2',
  'h3',
  'blockquote',
  'a',
]);

const sanitizeBlogHtml = (html: string) => {
  const parsed = new DOMParser().parseFromString(html, 'text/html');

  parsed.body.querySelectorAll('*').forEach((element) => {
    const tagName = element.tagName.toLowerCase();

    if (!ALLOWED_BLOG_TAGS.has(tagName)) {
      element.replaceWith(...Array.from(element.childNodes));
      return;
    }

    Array.from(element.attributes).forEach((attribute) => {
      const isSafeLink =
        tagName === 'a' &&
        attribute.name === 'href' &&
        (() => {
          try {
            const protocol = new URL(attribute.value, window.location.origin).protocol;
            return ['http:', 'https:', 'mailto:'].includes(protocol);
          } catch {
            return false;
          }
        })();

      if (!isSafeLink) {
        element.removeAttribute(attribute.name);
      }
    });
  });

  return parsed.body.innerHTML;
};

<<<<<<< HEAD
const AUTHOR_PLACEHOLDER = '/blog-author-placeholder.svg';

const AuthorByline = ({ blog }: { blog: Blog }) => {
  const photo = resolveImageUrl(blog.authorImage || AUTHOR_PLACEHOLDER);
  const linkedin = socialProfileUrl(blog.linkedinUrl, 'linkedin.com');
  const instagram = socialProfileUrl(blog.instagramUrl, 'instagram.com');
  const posted = blog.createdAt ? new Date(blog.createdAt).toLocaleDateString() : '—';

  return (
    <div className="flex items-center gap-3 mb-4">
      <img
        src={photo}
        alt=""
        width={48}
        height={48}
        className="h-12 w-12 shrink-0 border-2 border-black object-cover bg-[#1E3A8A]"
      />
      <div className="min-w-0">
        <p className="text-sm font-bold leading-tight">{blog.author}</p>
        <p className="text-xs text-gray-800 mt-0.5">{posted}</p>
        {(linkedin || instagram) && (
          <div className="flex flex-wrap gap-2 mt-2">
            {linkedin && (
              <a
                href={linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 border-2 border-black bg-white shadow-retro"
              >
                <i className="icon-social-linkedin" aria-hidden="true" />
                LinkedIn
                <span className="sr-only"> profile of {blog.author}</span>
              </a>
            )}
            {instagram && (
              <a
                href={instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 border-2 border-black bg-white shadow-retro"
              >
                <i className="icon-social-instagram" aria-hidden="true" />
                Instagram
                <span className="sr-only"> profile of {blog.author}</span>
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

=======
>>>>>>> eb43266e4b277cd043c2c3e4a7e821df89f7a1a1
const BlogDetail = () => {
  const params = useParams();
  const idOrSlug = params.idOrSlug ?? null;

  const [blog, setBlog] = useState<Blog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchBlog = async () => {
      if (!idOrSlug) return;
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<Blog>(`/api/blogs/${idOrSlug}`);
        setBlog(res.data);
      } catch {
        setError('Failed to load blog post.');
        setBlog(null);
      } finally {
        setLoading(false);
      }
    };

    fetchBlog();
  }, [idOrSlug]);

  const plainText = blog
    ? blog.content.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim()
    : '';

  const blogPath = blog
    ? `/blogs/${blog.slug || blog.id}`
    : idOrSlug
      ? `/blogs/${idOrSlug}`
      : '/blogs';

  return (
    <div className="space-y-4">
      <Seo
        title={blog?.title || 'Blog Post'}
        description={
          plainText
            ? plainText.slice(0, 160)
            : 'Read posts from Microsoft Club GIKI.'
        }
        path={blogPath}
      />
      <WindowCard title="Notepad - Blog Post">
        {loading && <p className="text-sm">Loading...</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!loading && !error && blog && (
          <article className="font-body">
            <div className="bg-[#fef9c3] border-retro border-black rounded-retro shadow-retro p-5 md:p-6">
<<<<<<< HEAD
              <AuthorByline blog={blog} />
=======
              <p className="text-xs text-gray-800 mb-3">
                By {blog.author} •{' '}
                {blog.createdAt
                  ? new Date(blog.createdAt).toLocaleDateString()
                  : '—'}
              </p>
>>>>>>> eb43266e4b277cd043c2c3e4a7e821df89f7a1a1
              {blog.tags && blog.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-4">
                  {blog.tags.map((t) => (
                    <span
                      key={t}
                      className="text-[10px] px-2 py-0.5 border border-black bg-white"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}

              <div
                className="text-sm leading-6 text-black [&_p]:mb-3 [&_ul]:list-disc [&_li]:ml-5 [&_h1]:text-base [&_h2]:text-sm [&_h3]:text-sm [&_blockquote]:border-l-4 [&_blockquote]:border-black [&_blockquote]:pl-3 [&_a]:underline [&_a]:underline-offset-2"
                dangerouslySetInnerHTML={{
                  __html: blog.content ? sanitizeBlogHtml(blog.content) : '',
                }}
              />
            </div>
          </article>
        )}
      </WindowCard>
    </div>
  );
};

export default BlogDetail;

