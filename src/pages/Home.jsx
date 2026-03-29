import { motion } from 'framer-motion'
import { CheckCircle2, Zap, Shield, Clock, ArrowRight, Star, Users, Smartphone, ShoppingCart, AlertCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppContext } from '../hooks/useAppContext'
import { useToast } from '../hooks/useToast'

// ============ Hero Section ============
function HeroSection() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.2, delayChildren: 0.1 },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
  }

  return (
    <section className="pt-32 pb-20 px-4 bg-white dark:bg-gray-900">
      <div className="container-safe">
        <motion.div
          className="grid lg:grid-cols-2 gap-12 items-center"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {/* Left Content */}
          <div className="space-y-8">
            <motion.div variants={itemVariants} className="space-y-3">
              <span className="inline-block px-4 py-1.5 bg-primary-50 text-primary-600 font-semibold text-sm rounded-full">
                The Future of Retail
              </span>
              <h1 className="text-5xl sm:text-6xl font-heading font-bold text-gray-900 dark:text-white leading-tight">
                Shopping Made Instant
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-300 max-w-xl">
                Scan. Shop. Done. FlashCart transforms the retail experience with barcode scanning and instant checkout technology.
              </p>
            </motion.div>

            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4">
              <button className="btn-primary shadow-lg hover:shadow-xl hover:scale-105">
                <span className="flex items-center justify-center gap-2">
                  Start Shopping <ArrowRight size={20} />
                </span>
              </button>
              <button className="btn-secondary hover:scale-105">
                Watch Demo
              </button>
            </motion.div>

            <motion.div variants={itemVariants} className="flex gap-8 pt-4">
              <div>
                <p className="text-3xl font-bold text-primary-500">50K+</p>
                <p className="text-gray-600 dark:text-gray-300">Active Users</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-accent-500">2.5M+</p>
                <p className="text-gray-600 dark:text-gray-300">Items Scanned</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-primary-500">4.9★</p>
                <p className="text-gray-600 dark:text-gray-300">App Rating</p>
              </div>
            </motion.div>
          </div>

          {/* Right Mockup */}
          <motion.div
            variants={itemVariants}
            className="relative"
          >
            <div className="relative w-full h-96 bg-gradient-to-br from-primary-100 to-accent-100 rounded-3xl shadow-2xl flex items-center justify-center overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-primary-500/10 to-accent-500/10" />
              
              {/* Animated phone mockup shape */}
              <div className="absolute inset-6 bg-white rounded-2xl shadow-2xl border-8 border-dark-text/5 flex items-center justify-center">
                <div className="w-full h-full flex flex-col items-center justify-center space-y-6 p-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl flex items-center justify-center text-white text-2xl">
                    📱
                  </div>
                  <div className="space-y-2 text-center">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">Scan & Checkout</p>
                    <p className="text-xs text-gray-600 dark:text-gray-300">in under 30 seconds</p>
                  </div>
                </div>
              </div>

              {/* Floating badges */}
              <motion.div
                className="absolute -top-2 -right-2 bg-accent-500 text-white px-4 py-2 rounded-full text-sm font-semibold shadow-lg"
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 3, repeat: Infinity }}
              >
                ⚡ 30 seconds
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}

// ============ Social Proof Section ============
function SocialProofSection() {
  const companies = ['TechRetail Co', 'ShopHub', 'RetailMax', 'QuickMart', 'Smart Store']

  return (
    <section className="py-16 px-4 bg-white dark:bg-gray-900 border-y border-border dark:border-gray-800">
      <div className="container-safe">
        <div className="text-center mb-12">
          <p className="text-gray-600 dark:text-gray-300 font-semibold mb-2">Trusted by leading retailers</p>
          <h2 className="text-2xl font-heading font-bold text-gray-900 dark:text-white">Partners & Customers</h2>
        </div>
        <div className="flex flex-wrap justify-center items-center gap-8 md:gap-12">
          {companies.map((company, idx) => (
            <div key={idx} className="text-center group">
              <div className="w-24 h-24 bg-gradient-to-br from-primary-100 dark:from-primary-700 to-accent-100 dark:to-accent-700 rounded-2xl flex items-center justify-center mb-3 group-hover:shadow-lg transition-smooth">
                <span className="text-2xl font-bold text-primary-500 dark:text-primary-300">{company.charAt(0)}</span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-300">{company}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ============ Features Section ============
function FeaturesSection() {
  const features = [
    {
      icon: <Zap className="w-6 h-6" />,
      title: 'Smart Scan',
      description: 'Industry-leading barcode scanning technology with 99.9% accuracy.',
      color: 'from-primary-500 to-primary-600',
    },
    {
      icon: <Clock className="w-6 h-6" />,
      title: 'Instant Checkout',
      description: 'Complete your purchase in seconds with one-tap payment processing.',
      color: 'from-accent-500 to-accent-600',
    },
    {
      icon: <Shield className="w-6 h-6" />,
      title: 'Secure Payments',
      description: 'Bank-level encryption and PCI-DSS compliance for your safety.',
      color: 'from-blue-500 to-blue-600',
    },
    {
      icon: <ShoppingCart className="w-6 h-6" />,
      title: 'Real-time Cart',
      description: 'Live inventory sync and instant price updates across all devices.',
      color: 'from-purple-500 to-purple-600',
    },
  ]

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.15 },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  }

  return (
    <section id="features" className="py-20 px-4 bg-white dark:bg-gray-900">
      <div className="container-safe">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-4xl font-heading font-bold text-gray-900 dark:text-white mb-4">Powerful Features</h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">Everything you need for a seamless shopping experience</p>
        </motion.div>

        <motion.div
          className="grid md:grid-cols-2 lg:grid-cols-4 gap-6"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
        >
          {features.map((feature, idx) => (
            <motion.div
              key={idx}
              variants={itemVariants}
              className="card-base p-6 hover:shadow-lg hover:-translate-y-2 group dark:bg-gray-800"
            >
              <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${feature.color} text-white flex items-center justify-center mb-4 group-hover:scale-110 transition-smooth`}>
                {feature.icon}
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-primary-500 transition-smooth">{feature.title}</h3>
              <p className="text-gray-600 dark:text-gray-300 text-sm">{feature.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

// ============ How It Works Section ============
function HowItWorksSection() {
  const steps = [
    { number: '1', title: 'Open App', description: 'Launch FlashCart and enable camera permissions' },
    { number: '2', title: 'Scan Items', description: 'Point at any barcode and let AI do the work' },
    { number: '3', title: 'Review Cart', description: 'See real-time prices and make adjustments' },
    { number: '4', title: 'Checkout Instantly', description: 'Pay securely in seconds with saved cards' },
  ]

  return (
    <section id="how-it-works" className="py-20 px-4 bg-white dark:bg-gray-900">
      <div className="container-safe">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-4xl font-heading font-bold text-gray-900 dark:text-white mb-4">How It Works</h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">Simple, fast, and intuitive</p>
        </motion.div>

        <div className="grid md:grid-cols-4 gap-6 md:gap-4">
          {steps.map((step, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              viewport={{ once: true }}
              className="relative"
            >
              {/* Step Card */}
              <div className="card-base p-6 text-center h-full dark:bg-gray-800">
                <div className="inline-block w-14 h-14 rounded-full bg-primary-500 text-white font-bold text-xl flex items-center justify-center mb-4 mx-auto">
                  {step.number}
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{step.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">{step.description}</p>
              </div>

              {/* Arrow connector */}
              {idx < steps.length - 1 && (
                <div className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10">
                  <ArrowRight className="w-6 h-6 text-primary-300" />
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ============ Demo Section ============
function DemoSection() {
  return (
    <section className="py-20 px-4 bg-gradient-to-br from-primary-50 to-accent-50 dark:from-gray-800 dark:to-gray-900">
      <div className="container-safe">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-4xl font-heading font-bold text-gray-900 dark:text-white mb-4">See It In Action</h2>
          <p className="text-lg text-gray-600 dark:text-gray-300">Watch how FlashCart transforms the shopping experience</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto"
        >
          <div className="aspect-video bg-dark-text/5 dark:bg-white/5 rounded-2xl flex items-center justify-center border-2 border-primary-200 dark:border-primary-500/30 group cursor-pointer hover:border-primary-400 dark:hover:border-primary-400 transition-smooth shadow-xl hover:shadow-2xl">
            <button className="w-20 h-20 bg-primary-500 text-white rounded-full flex items-center justify-center hover:bg-primary-600 transition-smooth shadow-lg hover:shadow-xl">
              <svg className="w-8 h-8 ml-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

// ============ Benefits Section ============
function BenefitsSection() {
  const benefits = [
    ['No more checkout lines', 'Shop at your own pace without waiting'],
    ['Transparent pricing', 'Real-time price updates and discounts'],
    ['Loyalty rewards', 'Earn points on every purchase instantly'],
    ['Payment flexibility', 'Support for all major payment methods'],
    ['Shopping history', 'Access your receipts anytime, anywhere'],
    ['Smart recommendations', 'Get personalized product suggestions'],
  ]

  return (
    <section className="py-20 px-4 bg-background">
      <div className="container-safe">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-4xl font-heading font-bold text-gray-900 dark:text-white mb-4">Why Choose FlashCart?</h2>
          <p className="text-lg text-gray-600 dark:text-gray-300">The smarter way to shop</p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {benefits.map((benefit, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              viewport={{ once: true }}
              className="card-base p-6 flex items-start gap-4 hover:shadow-lg transition-smooth dark:bg-gray-800"
            >
              <CheckCircle2 className="w-6 h-6 text-accent-500 flex-shrink-0 mt-1" />
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white mb-1">{benefit[0]}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">{benefit[1]}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ============ Testimonials Section ============
function TestimonialsSection() {
  const testimonials = [
    {
      quote: "FlashCart has completely changed how I shop. No more lines, just scan and go!",
      author: "Sarah Johnson",
      role: "Regular Shopper",
      avatar: "SJ",
      rating: 5,
    },
    {
      quote: "The scanning accuracy is impressive. Never had a single error in my grocery runs.",
      author: "Michael Chen",
      role: "Frequent User",
      avatar: "MC",
      rating: 5,
    },
    {
      quote: "Finally, a shopping experience designed for busy people. Love the instant checkout!",
      author: "Emma Williams",
      role: "Retail Manager",
      avatar: "EW",
      rating: 5,
    },
  ]

  return (
    <section id="testimonials" className="py-20 px-4 bg-white dark:bg-gray-900">
      <div className="container-safe">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-4xl font-heading font-bold text-gray-900 dark:text-white mb-4">Loved by Customers</h2>
          <p className="text-lg text-gray-600 dark:text-gray-300">Join thousands of happy shoppers</p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              viewport={{ once: true }}
              className="card-base p-8 hover:shadow-lg transition-smooth dark:bg-gray-800"
            >
              <div className="flex gap-1 mb-4">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                ))}
              </div>
              <p className="text-gray-900 dark:text-white mb-6 leading-relaxed">"{testimonial.quote}"</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary-500 text-white flex items-center justify-center font-semibold">
                  {testimonial.avatar}
                </div>
                <div>
                  <p className="font-bold text-gray-900 dark:text-white text-sm">{testimonial.author}</p>
                  <p className="text-xs text-gray-600 dark:text-gray-300">{testimonial.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ============ Products Section ============
function ProductsSection() {
  const { products, addToCart } = useAppContext()
  const { success, error, warning } = useToast()

  const handleAddToCart = (product) => {
    if (product.stock <= 0) {
      error('This product is out of stock')
      return
    }
    addToCart(product)
    success(`${product.name} added to cart!`)
  }

  return (
    <section className="py-20 px-4 bg-background">
      <div className="container-safe">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-4xl font-heading font-bold text-gray-900 dark:text-white mb-4">Featured Products</h2>
          <p className="text-lg text-gray-600 dark:text-gray-300">Browse our collection and shop with ease</p>
        </motion.div>

        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
        >
          {products.map((product, idx) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              viewport={{ once: true }}
              className={`card-base p-6 flex flex-col hover:shadow-lg transition-smooth dark:bg-gray-800 ${
                product.stock === 0 ? 'opacity-60' : ''
              }`}
            >
              {/* Product Image/Icon */}
              <div className="w-full h-48 bg-gradient-to-br from-primary-100 dark:from-primary-700 to-accent-100 dark:to-accent-700 rounded-lg flex items-center justify-center text-6xl mb-4">
                {product.image}
              </div>

              {/* Product Info */}
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{product.name}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">{product.category}</p>

              {/* Stock Info */}
              <div className="mb-4">
                {product.stock > 0 ? (
                  <span className="inline-block px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                    {product.stock} in stock
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
                    <AlertCircle size={12} />
                    Out of stock
                  </span>
                )}
              </div>

              {/* Price & Button */}
              <div className="mt-auto">
                <p className="text-2xl font-bold text-primary-500 mb-4">
                  ₹{product.price.toLocaleString('en-IN')}
                </p>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleAddToCart(product)}
                  disabled={product.stock === 0}
                  className="w-full py-2.5 bg-primary-500 text-white font-semibold rounded-lg hover:bg-primary-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                >
                  <ShoppingCart size={18} />
                  {product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
                </motion.button>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* View All Products Link */}
        <div className="text-center mt-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <Link
              to="/cart"
              className="inline-flex items-center gap-2 px-8 py-3 bg-accent-500 text-white font-semibold rounded-lg hover:bg-accent-600 transition-colors"
            >
              View Cart <ArrowRight size={20} />
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  )
}


function CTABanner() {
  return (
    <section id="cta" className="py-20 px-4 bg-gradient-to-r from-primary-500 to-accent-500 text-white">
      <div className="container-safe">
        <motion.div
          className="text-center max-w-3xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-4xl font-heading font-bold mb-4">Ready to Shop Smarter?</h2>
          <p className="text-lg text-white/90 mb-8 leading-relaxed">
            Join 50,000+ happy shoppers who've already switched to FlashCart. Get instant checkout and save time on every visit.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button className="px-8 py-3 bg-white text-primary-600 font-bold rounded-lg hover:bg-gray-100 transition-smooth">
              Download App Now
            </button>
            <button className="px-8 py-3 border-2 border-white text-white font-bold rounded-lg hover:bg-white/10 transition-smooth">
              Learn More
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

// ============ Footer ============
function Footer() {
  const currentYear = new Date().getFullYear()

  const footerLinks = {
    Product: ['Features', 'Security', 'Blog'],
    Company: ['About', 'Careers', 'Press', 'Contact'],
    Legal: ['Privacy', 'Terms', 'Cookies', 'Compliance'],
    Social: ['Twitter', 'LinkedIn', 'Facebook', 'Instagram'],
  }

  return (
    <footer className="bg-gray-900 dark:bg-gray-950 text-gray-900 dark:text-white py-16 px-4">
      <div className="container-safe">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-primary-500 flex items-center justify-center">⚡</div>
              <span className="font-bold text-lg text-white">FlashCart</span>
            </div>
            <p className="text-gray-300 text-sm">The future of smart shopping</p>
          </div>

          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="font-bold mb-4 text-white">{category}</h4>
              <ul className="space-y-2">
                {links.map((link) => (
                  <li key={link}>
                    <a href="#" className="text-gray-300 hover:text-white transition-smooth text-sm">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-700 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-gray-300 text-sm">© {currentYear} FlashCart. All rights reserved.</p>
          <div className="flex gap-4">
            <a href="#" className="text-gray-300 hover:text-white transition-smooth">🔒 Privacy</a>
            <a href="#" className="text-gray-300 hover:text-white transition-smooth">📋 Terms</a>
            <a href="#" className="text-gray-300 hover:text-white transition-smooth">🍪 Cookies</a>
          </div>
        </div>
      </div>
    </footer>
  )
}

// ============ Main Home Component ============
export default function Home() {
  return (
    <div className="w-full overflow-hidden pt-24">
      <HeroSection />
      <SocialProofSection />
      <FeaturesSection />
      <HowItWorksSection />
      <DemoSection />
      <BenefitsSection />
      <ProductsSection />
      <TestimonialsSection />
      <CTABanner />
    </div>
  )
}

