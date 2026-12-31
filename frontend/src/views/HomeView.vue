<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'

import {
  Menu,
  X,
  ArrowRight,
  ArrowUpRight,
  Shirt,
  WashingMachine,
  Sparkles,
  MapPin,
  Phone,
  MessageCircle,
  Clock,
  ShieldCheck,
  Truck,
  CheckCircle2,
} from 'lucide-vue-next'

import { BUSINESS_CONTACT } from '../config/contact'
import { businessSettingsService, defaultBusinessSettings } from '../services/business-settings.service'

const menuOpen = ref(false)
const contact = ref({ ...defaultBusinessSettings, ...BUSINESS_CONTACT })
onMounted(async () => {
  try { contact.value = { ...contact.value, ...await businessSettingsService.getPublic() } } catch { /* Keep the configured contact details available if the API is offline. */ }
})

const navigation = [
  { name: 'Home', href: '#home' },
  { name: 'Services', href: '#services' },
  { name: 'How It Works', href: '#process' },
  { name: 'About Us', href: '#about' },
  { name: 'Contact', href: '#contact' },
]

const services = [
  {
    number: '01',
    title: 'Laundry Services',
    description:
      'Professional garment care to keep your everyday clothing fresh, clean and ready to wear.',
    image:
      'https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=900&q=85',
    icon: WashingMachine,
    items: [
      'Washing & Drying',
      'Wash & Iron',
      'Industrial Pressing',
      'Wash & Fold',
      'Pickup & Delivery',
    ],
  },
  {
    number: '02',
    title: 'Professional Cleaning',
    description:
      'Reliable cleaning services for spaces that deserve attention, care and a spotless finish.',
    image:
      'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=85',
    icon: Sparkles,
    items: [
      'Home Cleaning',
      'Office Cleaning',
      'Hostel Cleaning',
      'Hotel Cleaning',
      'General Cleaning',
    ],
  },
  {
    number: '03',
    title: 'T-Shirts & Clothing',
    description:
      'Explore comfortable everyday clothing and T-shirts selected for casual everyday style.',
    image:
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85',
    icon: Shirt,
    items: [
      'Quality T-Shirts',
      'Casual Wear',
      'Everyday Clothing',
      'Fashion Essentials',
      'Clothing Enquiries',
    ],
  },
]

const benefits = [
  {
    icon: ShieldCheck,
    title: 'Care You Can Trust',
    description: 'We treat your clothes and spaces with attention and care.',
  },
  {
    icon: Clock,
    title: 'Convenient Service',
    description: 'Simple arrangements designed around your everyday needs.',
  },
  {
    icon: Truck,
    title: 'Pickup & Delivery',
    description: 'Ask about convenient pickup and delivery arrangements.',
  },
]

const processSteps = [
  {
    number: '01',
    title: 'Get in Touch',
    description: 'Contact us through WhatsApp or phone.',
  },
  {
    number: '02',
    title: 'Choose Your Service',
    description: 'Tell us what you need and discuss the details.',
  },
  {
    number: '03',
    title: 'We Get to Work',
    description: 'Our team takes care of your laundry or cleaning needs.',
  },
  {
    number: '04',
    title: 'Enjoy the Results',
    description: 'Receive your fresh clothes or enjoy your clean space.',
  },
]

function whatsappUrl(message: string) {
  return `https://wa.me/${contact.value.whatsappNumber.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`
}

function closeMenu() {
  menuOpen.value = false
}
</script>

<template>
  <div class="site-wrapper">
    <!-- HEADER -->
    <header class="site-header">
      <div class="container header-inner">
        <a href="#home" class="brand" @click="closeMenu">
          <span class="brand-symbol">GAF</span>

          <span class="brand-details">
            <strong>GAF EXECUTIVE</strong>
            <small>LAUNDRY & CLEANING</small>
          </span>
        </a>

        <nav class="desktop-navigation">
          <a
            v-for="item in navigation"
            :key="item.name"
            :href="item.href"
          >
            {{ item.name }}
          </a>
        </nav>

        <a
          :href="whatsappUrl('Hello GAF Executive Laundry. I would like to make an enquiry.')"
          target="_blank"
          rel="noopener noreferrer"
          class="header-cta"
        >
          Contact Us
          <ArrowUpRight :size="17" />
        </a>

        <div class="landing-auth-actions">
          <RouterLink class="landing-login-link" to="/login">Log in</RouterLink>
          <RouterLink class="landing-register-link" to="/register">Register</RouterLink>
        </div>

        <button
          class="mobile-menu-button"
          type="button"
          :aria-label="menuOpen ? 'Close menu' : 'Open menu'"
          :aria-expanded="menuOpen"
          @click="menuOpen = !menuOpen"
        >
          <X v-if="menuOpen" :size="25" />
          <Menu v-else :size="25" />
        </button>
      </div>

      <nav v-if="menuOpen" class="mobile-navigation">
        <a
          v-for="item in navigation"
          :key="item.name"
          :href="item.href"
          @click="closeMenu"
        >
          {{ item.name }}
        </a>

        <a
          :href="whatsappUrl('Hello GAF Executive Laundry. I would like to make an enquiry.')"
          target="_blank"
          rel="noopener noreferrer"
          class="mobile-contact-link"
          @click="closeMenu"
        >
          Contact Us
          <ArrowUpRight :size="17" />
        </a>

        <RouterLink to="/login" @click="closeMenu">Log in</RouterLink>
        <RouterLink class="mobile-register-link" to="/register" @click="closeMenu">Create account</RouterLink>
      </nav>
    </header>

    <main>
      <!-- HERO -->
      <section id="home" class="hero-section">
        <div class="container hero-grid">
          <div class="hero-content">
            <span class="eyebrow">
              <span class="eyebrow-line"></span>
              PREMIUM LAUNDRY & CLEANING SERVICES
            </span>

            <h1>
              Fresh Clothes.<br />
              <span>Spotless Spaces.</span><br />
              Everyday Style.
            </h1>

            <p class="hero-description">
              From professional laundry and cleaning to quality everyday
              clothing, GAF Executive Laundry brings convenience and care
              together.
            </p>

            <div class="hero-actions">
              <a
                :href="whatsappUrl('Hello GAF Executive Laundry. I would like to enquire about your services.')"
                target="_blank"
                rel="noopener noreferrer"
                class="button-primary"
              >
                Make an Enquiry
                <ArrowRight :size="18" />
              </a>

              <a href="#services" class="button-secondary">
                Explore Services
              </a>
            </div>

            <div class="hero-location">
              <MapPin :size="17" />
              <span>{{ contact.location }}</span>
            </div>
          </div>

          <div class="hero-visual">
            <img
              src="https://images.unsplash.com/photo-1604335399105-a0c585fd81a1?auto=format&fit=crop&w=1200&q=90"
              alt="Freshly cleaned and neatly arranged laundry"
              class="hero-image"
            />

            <div class="hero-image-label">
              <span class="label-icon">
                <CheckCircle2 :size="20" />
              </span>

              <span>
                <strong>Care in every detail</strong>
                <small>Quality service, every time.</small>
              </span>
            </div>

            <div class="hero-image-number">
              <span>GAF</span>
              <small>EXECUTIVE</small>
            </div>
          </div>
        </div>
      </section>

      <!-- BRAND STRIP -->
      <section class="brand-strip">
        <div class="container brand-strip-inner">
          <span>FRESH CLOTHES</span>
          <span class="strip-dot"></span>
          <span>SPOTLESS SPACES</span>
          <span class="strip-dot"></span>
          <span>EVERYDAY STYLE</span>
        </div>
      </section>

      <!-- SERVICES -->
      <section id="services" class="services-section section-padding">
        <div class="container">
          <div class="section-heading">
            <div>
              <span class="eyebrow">WHAT WE OFFER</span>
              <h2>Services designed<br />around your everyday life.</h2>
            </div>

            <p>
              Whether it's your laundry, your home or your everyday wardrobe,
              we're here to make things easier.
            </p>
          </div>

          <div class="services-grid">
            <article
              v-for="service in services"
              :key="service.number"
              class="service-card"
            >
              <div class="service-image-wrapper">
                <img
                  :src="service.image"
                  :alt="service.title"
                  class="service-image"
                  loading="lazy"
                />

                <span class="service-number">{{ service.number }}</span>
              </div>

              <div class="service-content">
                <div class="service-title-row">
                  <span class="service-icon">
                    <component :is="service.icon" :size="22" />
                  </span>

                  <h3>{{ service.title }}</h3>
                </div>

                <p>{{ service.description }}</p>

                <ul class="service-items">
                  <li v-for="item in service.items" :key="item">
                    <CheckCircle2 :size="15" />
                    {{ item }}
                  </li>
                </ul>

                <a
                  :href="whatsappUrl(`Hello GAF Executive Laundry. I am interested in your ${service.title} services. Please provide more information.`)"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="service-link"
                >
                  Enquire About This Service
                  <ArrowUpRight :size="17" />
                </a>
              </div>
            </article>
          </div>
        </div>
      </section>

      <!-- BENEFITS -->
      <section class="benefits-section">
        <div class="container benefits-grid">
          <div class="benefits-intro">
            <span class="eyebrow">THE GAF EXPERIENCE</span>
            <h2>More than a service.<br />A better experience.</h2>
          </div>

          <div
            v-for="benefit in benefits"
            :key="benefit.title"
            class="benefit-item"
          >
            <span class="benefit-icon">
              <component :is="benefit.icon" :size="23" />
            </span>

            <h3>{{ benefit.title }}</h3>
            <p>{{ benefit.description }}</p>
          </div>
        </div>
      </section>

      <!-- PROCESS -->
      <section id="process" class="process-section section-padding">
        <div class="container">
          <div class="center-heading">
            <span class="eyebrow">SIMPLE & CONVENIENT</span>
            <h2>How it works</h2>
            <p>
              Getting started with GAF Executive Laundry is simple.
            </p>
          </div>

          <div class="process-grid">
            <article
              v-for="step in processSteps"
              :key="step.number"
              class="process-card"
            >
              <span class="process-number">{{ step.number }}</span>
              <h3>{{ step.title }}</h3>
              <p>{{ step.description }}</p>
            </article>
          </div>
        </div>
      </section>

      <!-- ABOUT -->
      <section id="about" class="about-section">
        <div class="container about-grid">
          <div class="about-image-wrapper">
            <img
              src="https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1100&q=85"
              alt="Clean and well-maintained interior space"
              loading="lazy"
            />

            <div class="about-image-caption">
              <span>GAF EXECUTIVE LAUNDRY</span>
              <small>Care. Quality. Convenience.</small>
            </div>
          </div>

          <div class="about-content">
            <span class="eyebrow">ABOUT GAF EXECUTIVE</span>

            <h2>
              Making everyday<br />
              care a little easier.
            </h2>

            <p>
              GAF Executive Laundry brings together laundry care,
              professional cleaning and everyday clothing under one brand.
            </p>

            <p>
              We believe looking after your clothes and maintaining clean
              spaces should be convenient. Our goal is to provide dependable
              services with attention to the details that matter.
            </p>

            <a
              :href="whatsappUrl('Hello GAF Executive Laundry. I would like to know more about your business.')"
              target="_blank"
              rel="noopener noreferrer"
              class="button-primary"
            >
              Get in Touch
              <ArrowRight :size="18" />
            </a>
          </div>
        </div>
      </section>

      <!-- CONTACT CTA -->
      <section id="contact" class="contact-section">
        <div class="container contact-inner">
          <div>
            <span class="eyebrow">LET'S GET STARTED</span>

            <h2>
              Ready for a fresher<br />
              everyday experience?
            </h2>

            <p>
              Talk to our team about laundry, cleaning or clothing enquiries.
            </p>
          </div>

          <div class="contact-actions">
            <a
              :href="whatsappUrl('Hello GAF Executive Laundry. I would like to make an enquiry.')"
              target="_blank"
              rel="noopener noreferrer"
              class="contact-whatsapp"
            >
              <MessageCircle :size="19" />
              Chat on WhatsApp
              <ArrowUpRight :size="18" />
            </a>

            <a
              :href="`tel:${contact.primaryPhone}`"
              class="contact-phone"
            >
              <Phone :size="18" />
              {{ contact.primaryPhone }}
            </a>
          </div>
        </div>
      </section>
    </main>

    <!-- FOOTER -->
    <footer class="site-footer">
      <div class="container footer-main">
        <div class="footer-brand-column">
          <a href="#home" class="brand footer-brand">
            <span class="brand-symbol">GAF</span>

            <span class="brand-details">
              <strong>GAF EXECUTIVE</strong>
              <small>LAUNDRY & CLEANING</small>
            </span>
          </a>

          <p>
            Fresh Clothes. Spotless Spaces. Everyday Style.
          </p>
        </div>

        <div class="footer-column">
          <h3>Explore</h3>

          <a href="#home">Home</a>
          <a href="#services">Our Services</a>
          <a href="#process">How It Works</a>
          <a href="#about">About Us</a>
          <a href="#contact">Contact</a>
        </div>

        <div class="footer-column">
          <h3>Our Services</h3>

          <a href="#services">Laundry Services</a>
          <a href="#services">Professional Cleaning</a>
          <a href="#services">T-Shirts & Clothing</a>
        </div>

        <div class="footer-column footer-contact">
          <h3>Get in Touch</h3>

          <a :href="`tel:${contact.primaryPhone}`">
            <Phone :size="16" />
            {{ contact.primaryPhone }}
          </a>

          <a :href="`tel:${contact.secondaryPhone}`">
            <Phone :size="16" />
            {{ contact.secondaryPhone }}
          </a>

          <a
            :href="whatsappUrl('Hello GAF Executive Laundry.')"
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle :size="16" />
            WhatsApp Us
          </a>

          <span class="footer-location">
            <MapPin :size="16" />
            {{ contact.location }}
          </span>
        </div>
      </div>

      <div class="container footer-bottom">
        <p>
          © {{ new Date().getFullYear() }} GAF Executive Laundry.
          All rights reserved.
        </p>

        <a href="#home">
          Back to top <ArrowUpRight :size="15" />
        </a>
      </div>
    </footer>

    <!-- FLOATING WHATSAPP BUTTON -->
    <a
      :href="whatsappUrl('Hello GAF Executive Laundry. I would like to make an enquiry.')"
      target="_blank"
      rel="noopener noreferrer"
      class="floating-whatsapp"
      aria-label="Chat with GAF Executive Laundry on WhatsApp"
    >
      <MessageCircle :size="25" />
    </a>
  </div>
</template>
