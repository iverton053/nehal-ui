import { motion } from 'framer-motion';
import { ArrowLeft, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Privacy Policy Page
 */
const PrivacyPolicy = () => {
  const lastUpdated = 'December 25, 2025';

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900">
      {/* Header */}
      <div className="bg-gray-900/80 backdrop-blur-lg border-b border-purple-500/20">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <Link
            to="/"
            className="inline-flex items-center space-x-2 text-purple-400 hover:text-purple-300 transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <div className="flex items-center space-x-3">
            <Shield className="w-8 h-8 text-purple-400" />
            <h1 className="text-3xl font-bold text-white">Privacy Policy</h1>
          </div>
          <p className="text-gray-400 mt-2">Last updated: {lastUpdated}</p>
        </div>
      </div>

      {/* Content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-4xl mx-auto px-4 py-12"
      >
        <div className="prose prose-invert prose-purple max-w-none">
          <div className="space-y-8 text-gray-300">
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">1. Introduction</h2>
              <p>
                Welcome to Iverton AI ("we," "our," or "us"). We are committed to protecting your privacy
                and ensuring the security of your personal information. This Privacy Policy explains how
                we collect, use, disclose, and safeguard your information when you use our platform,
                website, and services (collectively, the "Services").
              </p>
              <p className="mt-4">
                By accessing or using our Services, you agree to this Privacy Policy. If you do not agree
                with the terms of this Privacy Policy, please do not access the Services.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">2. Information We Collect</h2>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">2.1 Personal Information</h3>
              <p>We may collect personal information that you voluntarily provide, including:</p>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li>Name and contact information (email address, phone number)</li>
                <li>Account credentials (username, password)</li>
                <li>Billing information (payment card details, billing address)</li>
                <li>Company information (company name, job title)</li>
                <li>Communication preferences</li>
              </ul>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">2.2 Usage Data</h3>
              <p>We automatically collect certain information when you use our Services:</p>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li>Device information (IP address, browser type, operating system)</li>
                <li>Usage patterns and preferences</li>
                <li>Log data (access times, pages viewed, features used)</li>
                <li>Analytics data</li>
              </ul>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">2.3 Content Data</h3>
              <p>
                When you use our AI-powered features, we may process content you provide, including
                text, files, and other materials you upload or generate through our platform.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">3. How We Use Your Information</h2>
              <p>We use the collected information for various purposes:</p>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li>To provide, maintain, and improve our Services</li>
                <li>To process transactions and send related information</li>
                <li>To send administrative information, updates, and security alerts</li>
                <li>To respond to your comments, questions, and requests</li>
                <li>To provide customer support</li>
                <li>To personalize your experience</li>
                <li>To analyze usage patterns and improve our platform</li>
                <li>To detect, prevent, and address technical issues</li>
                <li>To comply with legal obligations</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">4. Data Sharing and Disclosure</h2>
              <p>We may share your information in the following circumstances:</p>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li><strong>Service Providers:</strong> Third-party vendors who assist in operating our Services</li>
                <li><strong>Business Partners:</strong> Trusted partners for integration purposes</li>
                <li><strong>Legal Requirements:</strong> When required by law or to protect our rights</li>
                <li><strong>Business Transfers:</strong> In connection with mergers, acquisitions, or asset sales</li>
                <li><strong>With Your Consent:</strong> When you have given explicit permission</li>
              </ul>
              <p className="mt-4">
                We do not sell your personal information to third parties.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">5. Data Security</h2>
              <p>
                We implement appropriate technical and organizational security measures to protect your
                personal information, including:
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li>AES-256 encryption for data at rest and in transit</li>
                <li>Regular security audits and assessments</li>
                <li>Access controls and authentication mechanisms</li>
                <li>Employee training on data protection</li>
                <li>Incident response procedures</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">6. Data Retention</h2>
              <p>
                We retain your personal information for as long as necessary to fulfill the purposes
                outlined in this Privacy Policy, unless a longer retention period is required or
                permitted by law. When we no longer need your information, we will securely delete
                or anonymize it.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">7. Your Rights</h2>
              <p>Depending on your location, you may have the following rights:</p>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li><strong>Access:</strong> Request a copy of your personal data</li>
                <li><strong>Rectification:</strong> Request correction of inaccurate data</li>
                <li><strong>Erasure:</strong> Request deletion of your data</li>
                <li><strong>Portability:</strong> Receive your data in a portable format</li>
                <li><strong>Restriction:</strong> Request limitation of processing</li>
                <li><strong>Objection:</strong> Object to certain processing activities</li>
                <li><strong>Withdraw Consent:</strong> Withdraw previously given consent</li>
              </ul>
              <p className="mt-4">
                To exercise these rights, please contact us at{' '}
                <a href="mailto:privacy@ivertonai.com" className="text-purple-400 hover:text-purple-300">
                  privacy@ivertonai.com
                </a>
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">8. International Data Transfers</h2>
              <p>
                Your information may be transferred to and processed in countries other than your
                country of residence. We ensure appropriate safeguards are in place to protect your
                data in accordance with applicable data protection laws.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">9. Children's Privacy</h2>
              <p>
                Our Services are not intended for individuals under the age of 16. We do not knowingly
                collect personal information from children. If you believe we have collected information
                from a child, please contact us immediately.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">10. Changes to This Policy</h2>
              <p>
                We may update this Privacy Policy from time to time. We will notify you of any changes
                by posting the new Privacy Policy on this page and updating the "Last updated" date.
                You are advised to review this Privacy Policy periodically for any changes.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">11. Contact Us</h2>
              <p>
                If you have any questions about this Privacy Policy or our data practices, please
                contact us:
              </p>
              <div className="mt-4 p-4 bg-gray-800/50 rounded-lg border border-purple-500/20">
                <p><strong>Iverton AI</strong></p>
                <p>Email: <a href="mailto:privacy@ivertonai.com" className="text-purple-400 hover:text-purple-300">privacy@ivertonai.com</a></p>
                <p>Support: <a href="mailto:support@ivertonai.com" className="text-purple-400 hover:text-purple-300">support@ivertonai.com</a></p>
                <p>Phone: +91 90575 43220</p>
              </div>
            </section>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default PrivacyPolicy;
