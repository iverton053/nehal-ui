/**
 * HTML Sanitization Utility
 * Uses DOMPurify to sanitize HTML content and prevent XSS attacks
 */
import DOMPurify from 'dompurify';

/**
 * Default DOMPurify configuration for general HTML content
 * Allows common formatting tags while stripping dangerous content
 */
const DEFAULT_CONFIG: DOMPurify.Config = {
  ALLOWED_TAGS: [
    // Text formatting
    'p', 'br', 'hr', 'span', 'div',
    'strong', 'b', 'em', 'i', 'u', 's', 'strike',
    'sub', 'sup', 'small', 'mark',
    // Headings
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    // Lists
    'ul', 'ol', 'li', 'dl', 'dt', 'dd',
    // Links and media (with restricted attributes)
    'a', 'img',
    // Tables
    'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'colgroup', 'col',
    // Semantic
    'article', 'section', 'header', 'footer', 'aside', 'nav', 'main',
    'figure', 'figcaption', 'blockquote', 'cite', 'q', 'code', 'pre', 'kbd',
    // Forms (display only, not functional)
    'label'
  ],
  ALLOWED_ATTR: [
    // Common attributes
    'class', 'id', 'style', 'title', 'dir', 'lang',
    // Links
    'href', 'target', 'rel',
    // Images
    'src', 'alt', 'width', 'height', 'loading',
    // Tables
    'colspan', 'rowspan', 'scope',
    // Data attributes
    'data-*'
  ],
  // Always use target="_blank" with rel="noopener noreferrer" for external links
  ADD_ATTR: ['target'],
  // Force links to open in new tab safely
  FORBID_TAGS: ['script', 'style', 'iframe', 'frame', 'frameset', 'object', 'embed', 'form', 'input', 'button', 'select', 'textarea'],
  FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur', 'onsubmit', 'onchange'],
  // Return string instead of DOM node
  RETURN_DOM: false,
  RETURN_DOM_FRAGMENT: false,
};

/**
 * Email-specific configuration - more permissive for email templates
 */
const EMAIL_CONFIG: DOMPurify.Config = {
  ...DEFAULT_CONFIG,
  ALLOWED_TAGS: [
    ...DEFAULT_CONFIG.ALLOWED_TAGS as string[],
    // Email-specific tags
    'center', 'font'
  ],
  ALLOWED_ATTR: [
    ...DEFAULT_CONFIG.ALLOWED_ATTR as string[],
    // Email-specific attributes
    'align', 'valign', 'bgcolor', 'background', 'border', 'cellpadding', 'cellspacing',
    'color', 'face', 'size'
  ],
};

/**
 * Strict configuration - minimal allowed tags
 */
const STRICT_CONFIG: DOMPurify.Config = {
  ALLOWED_TAGS: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'span'],
  ALLOWED_ATTR: ['class'],
  FORBID_TAGS: ['script', 'style', 'iframe', 'frame', 'frameset', 'object', 'embed', 'form', 'input', 'button', 'select', 'textarea', 'a', 'img'],
  FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur', 'onsubmit', 'onchange', 'href', 'src'],
};

/**
 * Sanitize HTML content using DOMPurify
 *
 * @param html - The HTML string to sanitize
 * @param config - Optional DOMPurify configuration
 * @returns Sanitized HTML string safe for rendering
 *
 * @example
 * // Basic usage
 * const clean = sanitizeHTML('<script>alert("xss")</script><p>Hello</p>');
 * // Returns: '<p>Hello</p>'
 *
 * @example
 * // With dangerouslySetInnerHTML
 * <div dangerouslySetInnerHTML={{ __html: sanitizeHTML(userContent) }} />
 */
export function sanitizeHTML(html: string, config?: DOMPurify.Config): string {
  if (!html || typeof html !== 'string') {
    return '';
  }
  return DOMPurify.sanitize(html, config || DEFAULT_CONFIG) as string;
}

/**
 * Sanitize HTML for email templates
 * More permissive to allow email-specific formatting
 *
 * @param html - The HTML string to sanitize
 * @returns Sanitized HTML string safe for email rendering
 */
export function sanitizeEmailHTML(html: string): string {
  if (!html || typeof html !== 'string') {
    return '';
  }
  return DOMPurify.sanitize(html, EMAIL_CONFIG) as string;
}

/**
 * Sanitize HTML with strict rules
 * Only allows basic text formatting, no links or images
 *
 * @param html - The HTML string to sanitize
 * @returns Strictly sanitized HTML string
 */
export function sanitizeStrictHTML(html: string): string {
  if (!html || typeof html !== 'string') {
    return '';
  }
  return DOMPurify.sanitize(html, STRICT_CONFIG) as string;
}

/**
 * Strip all HTML tags, returning only text content
 *
 * @param html - The HTML string to strip
 * @returns Plain text with all HTML removed
 */
export function stripHTML(html: string): string {
  if (!html || typeof html !== 'string') {
    return '';
  }
  return DOMPurify.sanitize(html, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }) as string;
}

/**
 * Create a sanitized HTML props object for use with dangerouslySetInnerHTML
 * This is a convenience function to make the code more readable
 *
 * @param html - The HTML string to sanitize
 * @param config - Optional DOMPurify configuration
 * @returns Object with __html property containing sanitized HTML
 *
 * @example
 * <div {...createSanitizedHTML(userContent)} />
 */
export function createSanitizedHTML(html: string, config?: DOMPurify.Config): { dangerouslySetInnerHTML: { __html: string } } {
  return {
    dangerouslySetInnerHTML: {
      __html: sanitizeHTML(html, config)
    }
  };
}

/**
 * Create sanitized HTML props for email content
 *
 * @param html - The HTML string to sanitize
 * @returns Object with __html property containing sanitized email HTML
 */
export function createSanitizedEmailHTML(html: string): { dangerouslySetInnerHTML: { __html: string } } {
  return {
    dangerouslySetInnerHTML: {
      __html: sanitizeEmailHTML(html)
    }
  };
}

export default {
  sanitizeHTML,
  sanitizeEmailHTML,
  sanitizeStrictHTML,
  stripHTML,
  createSanitizedHTML,
  createSanitizedEmailHTML
};
