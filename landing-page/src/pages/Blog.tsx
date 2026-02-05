import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, Calendar, User } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Blog Page
 */
const Blog = () => {
  const blogPosts = [
    {
      title: '10 Ways AI is Transforming Social Media Management',
      excerpt: 'Discover how AI-powered tools are helping agencies work smarter, not harder. From content generation to analytics, the future is here.',
      author: 'Iverton Team',
      date: 'Dec 20, 2025',
      category: 'AI & Automation',
      image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400',
    },
    {
      title: 'How to Scale Your Agency Without Burning Out',
      excerpt: 'Learn the strategies that successful agency owners use to grow their client base while maintaining work-life balance.',
      author: 'Iverton Team',
      date: 'Dec 15, 2025',
      category: 'Agency Growth',
      image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=400',
    },
    {
      title: 'The Ultimate Guide to Client Reporting',
      excerpt: 'Stop spending hours on reports. Learn how to create beautiful, automated reports that actually impress your clients.',
      author: 'Iverton Team',
      date: 'Dec 10, 2025',
      category: 'Client Management',
      image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400',
    },
    {
      title: 'Content Calendar Best Practices for Agencies',
      excerpt: 'Master the art of content planning across multiple clients and platforms with these proven strategies.',
      author: 'Iverton Team',
      date: 'Dec 5, 2025',
      category: 'Content Strategy',
      image: 'https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400',
    },
    {
      title: 'White-Label Client Portals: A Game Changer',
      excerpt: 'How offering branded client portals can increase retention, reduce support tickets, and make you look more professional.',
      author: 'Iverton Team',
      date: 'Nov 28, 2025',
      category: 'Client Management',
      image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400',
    },
    {
      title: 'Mastering Instagram Reels for Your Clients',
      excerpt: 'Short-form video is king. Learn how to create and schedule Reels that drive engagement and results.',
      author: 'Iverton Team',
      date: 'Nov 20, 2025',
      category: 'Social Media',
      image: 'https://images.unsplash.com/photo-1611262588024-d12430b98920?w=400',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900">
      {/* Header */}
      <div className="bg-gray-900/80 backdrop-blur-lg border-b border-purple-500/20">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <Link
            to="/"
            className="inline-flex items-center space-x-2 text-purple-400 hover:text-purple-300 transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <div className="flex items-center space-x-3">
            <BookOpen className="w-8 h-8 text-purple-400" />
            <h1 className="text-3xl font-bold text-white">Blog</h1>
          </div>
          <p className="text-gray-400 mt-2">Tips, guides, and insights for social media agencies</p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Blog Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {blogPosts.map((post, index) => (
            <motion.article
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="bg-gray-800/50 rounded-xl border border-purple-500/20 overflow-hidden hover:border-purple-500/40 transition-colors cursor-pointer group"
            >
              <div className="aspect-video bg-gray-700 overflow-hidden">
                <img
                  src={post.image}
                  alt={post.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-6">
                <div className="text-xs text-purple-400 font-medium mb-2">{post.category}</div>
                <h2 className="text-xl font-bold text-white mb-3 group-hover:text-purple-300 transition-colors">
                  {post.title}
                </h2>
                <p className="text-gray-400 text-sm mb-4 line-clamp-2">{post.excerpt}</p>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <div className="flex items-center space-x-1">
                    <User className="w-3 h-3" />
                    <span>{post.author}</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Calendar className="w-3 h-3" />
                    <span>{post.date}</span>
                  </div>
                </div>
              </div>
            </motion.article>
          ))}
        </div>

        {/* Newsletter CTA */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mt-16 text-center"
        >
          <div className="p-8 bg-gradient-to-br from-purple-600/20 to-indigo-600/20 rounded-2xl border border-purple-500/30 max-w-2xl mx-auto">
            <h3 className="text-2xl font-bold text-white mb-4">Stay Updated</h3>
            <p className="text-gray-300 mb-6">
              Get the latest tips and insights delivered to your inbox weekly.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 px-4 py-3 rounded-lg bg-gray-800/50 border border-purple-500/30 text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
              />
              <button className="btn-primary whitespace-nowrap">
                Subscribe
              </button>
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  );
};

export default Blog;
