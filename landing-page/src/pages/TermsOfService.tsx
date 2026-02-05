import { motion } from 'framer-motion';
import { ArrowLeft, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Terms of Service Page
 */
const TermsOfService = () => {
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
            <FileText className="w-8 h-8 text-purple-400" />
            <h1 className="text-3xl font-bold text-white">Terms of Service</h1>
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
              <h2 className="text-2xl font-bold text-white mb-4">1. Agreement to Terms</h2>
              <p>
                By accessing or using Iverton AI's platform, website, and services (collectively, the
                "Services"), you agree to be bound by these Terms of Service ("Terms"). If you disagree
                with any part of these terms, you may not access the Services.
              </p>
              <p className="mt-4">
                These Terms apply to all visitors, users, and others who access or use the Services.
                We reserve the right to update these Terms at any time. Your continued use of the
                Services after changes constitutes acceptance of the new Terms.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">2. Description of Services</h2>
              <p>
                Iverton AI provides an AI-powered business automation and dashboard platform that includes:
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li>AI content generation tools (ad copy, blog posts, scripts, landing pages)</li>
                <li>Marketing automation and campaign management</li>
                <li>Customer relationship management (CRM)</li>
                <li>Workflow automation and integrations</li>
                <li>Analytics and reporting dashboards</li>
                <li>Team collaboration and management tools</li>
                <li>Client portal and white-label solutions</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">3. Account Registration</h2>
              <p>
                To access certain features of the Services, you must register for an account. You agree to:
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li>Provide accurate, current, and complete information during registration</li>
                <li>Maintain and promptly update your account information</li>
                <li>Maintain the security of your password and account</li>
                <li>Accept responsibility for all activities that occur under your account</li>
                <li>Notify us immediately of any unauthorized access or use</li>
              </ul>
              <p className="mt-4">
                You must be at least 16 years old to create an account. By creating an account, you
                represent that you meet this requirement.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">4. Subscription and Payments</h2>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">4.1 Subscription Plans</h3>
              <p>
                We offer various subscription plans with different features and pricing. Details of
                each plan are available on our pricing page. We reserve the right to modify pricing
                with reasonable notice.
              </p>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">4.2 Billing</h3>
              <p>
                Subscription fees are billed in advance on a monthly or annual basis. All fees are
                non-refundable except as expressly stated in these Terms or required by law.
              </p>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">4.3 Cancellation</h3>
              <p>
                You may cancel your subscription at any time. Cancellation will be effective at the
                end of your current billing period. You will continue to have access to the Services
                until then.
              </p>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">4.4 Free Trials</h3>
              <p>
                We may offer free trials for certain plans. After the trial period, you will be
                automatically charged unless you cancel before the trial ends.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">5. Acceptable Use</h2>
              <p>You agree not to use the Services to:</p>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li>Violate any applicable laws or regulations</li>
                <li>Infringe on intellectual property rights of others</li>
                <li>Transmit malware, viruses, or harmful code</li>
                <li>Attempt to gain unauthorized access to systems or data</li>
                <li>Engage in harassment, abuse, or harm to others</li>
                <li>Generate spam or unsolicited communications</li>
                <li>Create deceptive or misleading content</li>
                <li>Violate the privacy of others</li>
                <li>Interfere with the proper functioning of the Services</li>
                <li>Reverse engineer or attempt to extract source code</li>
                <li>Use automated tools to access the Services without permission</li>
                <li>Resell or redistribute the Services without authorization</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">6. Content and Intellectual Property</h2>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">6.1 Your Content</h3>
              <p>
                You retain ownership of content you create or upload to the Services. By using the
                Services, you grant us a license to use, store, and process your content as necessary
                to provide the Services.
              </p>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">6.2 AI-Generated Content</h3>
              <p>
                Content generated using our AI tools is provided for your use. You are responsible
                for reviewing and verifying AI-generated content before use. We make no guarantees
                about the accuracy, completeness, or suitability of AI-generated content.
              </p>

              <h3 className="text-xl font-semibold text-white mt-6 mb-3">6.3 Our Intellectual Property</h3>
              <p>
                The Services, including all software, designs, text, graphics, and other materials,
                are owned by Iverton AI and protected by intellectual property laws. You may not
                copy, modify, or distribute our materials without permission.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">7. Third-Party Services</h2>
              <p>
                The Services may integrate with or contain links to third-party services. We are not
                responsible for the content, privacy policies, or practices of third-party services.
                Your use of third-party services is governed by their respective terms.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">8. Disclaimer of Warranties</h2>
              <p>
                THE SERVICES ARE PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND,
                EITHER EXPRESS OR IMPLIED. WE DISCLAIM ALL WARRANTIES, INCLUDING IMPLIED WARRANTIES
                OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
              </p>
              <p className="mt-4">
                We do not warrant that the Services will be uninterrupted, secure, or error-free,
                that defects will be corrected, or that the Services are free of viruses or other
                harmful components.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">9. Limitation of Liability</h2>
              <p>
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, IVERTON AI SHALL NOT BE LIABLE FOR ANY
                INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING LOSS
                OF PROFITS, DATA, USE, OR GOODWILL.
              </p>
              <p className="mt-4">
                Our total liability for any claims arising from or related to the Services shall not
                exceed the amount you paid us in the twelve (12) months preceding the claim.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">10. Indemnification</h2>
              <p>
                You agree to indemnify and hold harmless Iverton AI, its officers, directors,
                employees, and agents from any claims, damages, losses, or expenses arising from:
              </p>
              <ul className="list-disc pl-6 mt-2 space-y-2">
                <li>Your use of the Services</li>
                <li>Your violation of these Terms</li>
                <li>Your violation of any rights of a third party</li>
                <li>Your content or data</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">11. Termination</h2>
              <p>
                We may terminate or suspend your account and access to the Services immediately,
                without prior notice, for any reason, including if you breach these Terms.
              </p>
              <p className="mt-4">
                Upon termination, your right to use the Services will cease immediately. We may
                delete your account and data after termination, subject to any legal retention
                requirements.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">12. Governing Law</h2>
              <p>
                These Terms shall be governed by and construed in accordance with the laws of India,
                without regard to its conflict of law provisions. Any disputes arising from these
                Terms shall be resolved in the courts of India.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">13. Severability</h2>
              <p>
                If any provision of these Terms is found to be unenforceable or invalid, that
                provision shall be limited or eliminated to the minimum extent necessary, and the
                remaining provisions shall remain in full force and effect.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-white mb-4">14. Contact Us</h2>
              <p>
                If you have any questions about these Terms, please contact us:
              </p>
              <div className="mt-4 p-4 bg-gray-800/50 rounded-lg border border-purple-500/20">
                <p><strong>Iverton AI</strong></p>
                <p>Email: <a href="mailto:legal@ivertonai.com" className="text-purple-400 hover:text-purple-300">legal@ivertonai.com</a></p>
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

export default TermsOfService;
