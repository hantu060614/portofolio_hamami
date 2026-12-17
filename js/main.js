/**
 * main.js - Core UI, smooth scroll, GSAP animations, and navigation
 */

(() => {
    'use strict';

    const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasGsap = typeof gsap !== 'undefined';

    let lenis = null;
    let preloaderHandled = false;

    const initHeroAnimations = () => {
        if (prefersReducedMotion || !hasGsap) return;
        try {
            const tl = gsap.timeline();
            tl.from('.hero .reveal-text', {
                y: 40,
                opacity: 0,
                duration: 0.9,
                stagger: 0.12,
                ease: 'power3.out',
            }).from(
                '.scroll-indicator',
                {
                    opacity: 0,
                    y: -15,
                    duration: 0.7,
                    ease: 'power2.out',
                },
                '-=0.4'
            );
        } catch (err) {
            console.error('[main.js] Hero entrance failed:', err);
        }
    };

    const initPreloader = () => {
        const hidePreloader = () => {
            if (preloaderHandled) return;
            preloaderHandled = true;

            const preloader = document.querySelector('.preloader');
            if (!preloader || preloader.style.display === 'none') {
                document.body.classList.remove('loading');
                initHeroAnimations();
                return;
            }

            if (hasGsap) {
                gsap.to(preloader, {
                    opacity: 0,
                    duration: 0.6,
                    ease: 'power2.inOut',
                    onComplete: () => {
                        preloader.style.display = 'none';
                        document.body.classList.remove('loading');
                        initHeroAnimations();
                    },
                });
            } else {
                preloader.style.display = 'none';
                document.body.classList.remove('loading');
            }
        };

        const failsafeTimer = setTimeout(hidePreloader, 2500);
        window.addEventListener('load', () => {
            clearTimeout(failsafeTimer);
            setTimeout(hidePreloader, 350);
        });
    };

    const initSmoothScroll = () => {
        if (typeof Lenis === 'undefined') return;
        try {
            lenis = new Lenis({
                duration: 1.2,
                easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
                direction: 'vertical',
                gestureDirection: 'vertical',
                smooth: true,
                mouseMultiplier: 1,
                smoothTouch: false,
                touchMultiplier: 2,
                infinite: false,
            });

            if (hasGsap && typeof ScrollTrigger !== 'undefined') {
                lenis.on('scroll', ScrollTrigger.update);
            }

            const raf = (time) => {
                lenis.raf(time);
                requestAnimationFrame(raf);
            };
            requestAnimationFrame(raf);
        } catch (err) {
            console.error('[main.js] Failed to initialize Lenis:', err);
        }
    };

    const initPointerEffects = () => {
        if (!hasFinePointer || prefersReducedMotion || !hasGsap) return;

        // Magnetic buttons & social links
        document.querySelectorAll('[data-magnetic]').forEach((el) => {
            el.addEventListener('mousemove', (e) => {
                const rect = el.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;
                gsap.to(el, { x: x * 0.35, y: y * 0.35, duration: 0.45, ease: 'power3.out' });
            });

            el.addEventListener('mouseleave', () => {
                gsap.to(el, { x: 0, y: 0, duration: 0.6, ease: 'elastic.out(1, 0.3)' });
            });
        });

        // 3D Tilt cards (clamped +-4deg)
        document.querySelectorAll('.tilt-card').forEach((card) => {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const centerX = rect.width / 2;
                const centerY = rect.height / 2;
                if (centerX <= 0 || centerY <= 0) return;

                const rawRotX = ((e.clientY - rect.top - centerY) / centerY) * -4;
                const rawRotY = ((e.clientX - rect.left - centerX) / centerX) * 4;
                const rotateX = Math.max(-4, Math.min(4, rawRotX));
                const rotateY = Math.max(-4, Math.min(4, rawRotY));

                gsap.to(card, {
                    rotateX,
                    rotateY,
                    transformPerspective: 1200,
                    transformOrigin: 'center center',
                    duration: 0.35,
                    ease: 'power2.out',
                });
            });

            card.addEventListener('mouseleave', () => {
                gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.5, ease: 'power2.out' });
            });
        });
    };

    const setCounterValue = (el, value, target) => {
        el.textContent = Math.round(value) + (target > 10 ? '+' : '');
    };

    const initScrollAnimations = () => {
        const counters = document.querySelectorAll('.counter');

        if (prefersReducedMotion || !hasGsap || typeof ScrollTrigger === 'undefined') {
            counters.forEach((counter) => {
                const target = parseInt(counter.getAttribute('data-target'), 10) || 0;
                setCounterValue(counter, target, target);
            });
            return;
        }

        gsap.registerPlugin(ScrollTrigger);

        // Animate section titles; keep the About title anchored vertically so the 3D lanyard stays pinned
        gsap.utils.toArray('.section-title').forEach((title) => {
            const isAboutTitle = title.classList.contains('about-section-title');
            gsap.from(title, {
                scrollTrigger: {
                    trigger: title,
                    start: 'top 85%',
                    toggleActions: 'play none none reverse',
                },
                y: isAboutTitle ? 0 : 35,
                opacity: 0,
                duration: 0.8,
                ease: 'power3.out',
            });
        });

        // About stats counters using numeric proxy to avoid innerHTML parsing bugs
        counters.forEach((counter) => {
            const target = parseInt(counter.getAttribute('data-target'), 10) || 0;
            const state = { value: 0 };

            ScrollTrigger.create({
                trigger: counter,
                start: 'top 90%',
                once: true,
                onEnter: () => {
                    gsap.to(state, {
                        value: target,
                        duration: 1.8,
                        ease: 'power2.out',
                        onUpdate: () => setCounterValue(counter, state.value, target),
                    });
                },
            });
        });

        // Reveal cards & content blocks
        gsap.utils.toArray('.about-text p, .skill-category, .project-card, .timeline-item').forEach((el) => {
            gsap.from(el, {
                scrollTrigger: {
                    trigger: el,
                    start: 'top 88%',
                    toggleActions: 'play none none reverse',
                },
                y: 40,
                opacity: 0,
                duration: 0.75,
                ease: 'power3.out',
            });
        });
    };

    const initNavigation = () => {
        const navbar = document.querySelector('.navbar');
        const menuToggle = document.querySelector('.menu-toggle');
        const navLinks = document.querySelector('.nav-links');
        const navLinkEls = document.querySelectorAll('.nav-link');
        const sections = document.querySelectorAll('section[id]');
        const backToTop = document.getElementById('back-to-top');

        let lastScrollY = Math.max(0, window.scrollY);

        const toggleMenu = (open) => {
            if (!menuToggle || !navLinks) return;
            const isActive = typeof open === 'boolean' ? open : !navLinks.classList.contains('active');
            menuToggle.classList.toggle('active', isActive);
            navLinks.classList.toggle('active', isActive);
            menuToggle.setAttribute('aria-expanded', isActive ? 'true' : 'false');
            document.body.classList.toggle('menu-open', isActive);
        };

        if (menuToggle && navLinks) {
            menuToggle.addEventListener('click', () => toggleMenu());
            navLinkEls.forEach((link) => link.addEventListener('click', () => toggleMenu(false)));

            window.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && navLinks.classList.contains('active')) {
                    toggleMenu(false);
                    menuToggle.focus();
                }
            });
        }

        // Smooth anchor scrolling via Lenis when available
        document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
            anchor.addEventListener('click', (e) => {
                const href = anchor.getAttribute('href');
                if (!href || href === '#') return;
                const targetEl = document.querySelector(href);
                if (!targetEl) return;

                if (lenis) {
                    e.preventDefault();
                    lenis.scrollTo(targetEl, { duration: 1.1 });
                }
            });
        });

        // Combined scroll handler for navbar visibility and active nav link
        window.addEventListener(
            'scroll',
            () => {
                const currentScrollY = Math.max(0, window.scrollY);
                const isMenuOpen = navLinks && navLinks.classList.contains('active');

                if (navbar) {
                    if (currentScrollY > lastScrollY && currentScrollY > 120 && !isMenuOpen) {
                        navbar.classList.add('hidden');
                    } else {
                        navbar.classList.remove('hidden');
                    }
                }
                lastScrollY = currentScrollY;

                const scrollPosition = currentScrollY + 200;
                sections.forEach((sec) => {
                    const top = sec.offsetTop;
                    const height = sec.offsetHeight;
                    const id = sec.getAttribute('id');
                    if (scrollPosition >= top && scrollPosition < top + height) {
                        navLinkEls.forEach((link) => {
                            link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
                        });
                    }
                });
            },
            { passive: true }
        );

        if (backToTop) {
            backToTop.addEventListener('click', () => {
                if (lenis) lenis.scrollTo(0, { duration: 1.4 });
                else window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }
    };

    const tr = (key, fallback) => {
        if (window.PortfolioI18n && typeof window.PortfolioI18n.t === 'function') {
            return window.PortfolioI18n.t(key);
        }
        return fallback;
    };

    const setFormStatus = (statusEl, message, type = '') => {
        if (!statusEl) return;
        statusEl.textContent = message;
        statusEl.className = 'form-status';
        if (type) statusEl.classList.add(type);
    };

    const initContactForm = () => {
        const contactForm = document.getElementById('contact-form');
        if (!contactForm) return;

        const CONTACT_ENDPOINT = 'https://formsubmit.co/ajax/hantu060614@gmail.com';
        const submitBtn = contactForm.querySelector('button[type="submit"]');
        const statusEl = document.getElementById('form-status');
        if (!submitBtn) return;

        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            // Honeypot check to block automated bots silently
            const honeyInput = contactForm.querySelector('input[name="_honey"]');
            if (honeyInput && honeyInput.value.trim() !== '') return;

            if (window.location.protocol === 'file:') {
                setFormStatus(
                    statusEl,
                    tr('form.fileProtocol', 'Pengiriman email butuh server HTTP/HTTPS. Silakan hubungi via WhatsApp.'),
                    'is-error'
                );
                return;
            }

            const name = contactForm.querySelector('#name')?.value.trim() || '';
            const email = contactForm.querySelector('#email')?.value.trim() || '';
            const message = contactForm.querySelector('#message')?.value.trim() || '';

            if (!name || !email || !message) {
                setFormStatus(
                    statusEl,
                    tr('form.missingFields', 'Mohon lengkapi nama, email, dan pesan terlebih dahulu.'),
                    'is-error'
                );
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = tr('form.sending', 'Mengirim Pesan...');
            setFormStatus(statusEl, '');

            try {
                const response = await fetch(CONTACT_ENDPOINT, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                    },
                    body: JSON.stringify({
                        name,
                        email,
                        message,
                        _subject: `Pesan Baru Portofolio dari ${name}`,
                        _template: 'table',
                    }),
                });

                const result = await response.json().catch(() => ({}));
                const isSuccess = response.ok && (result.success === true || result.success === 'true');

                if (!isSuccess) {
                    throw new Error(result.message || 'Gagal mengirim pesan');
                }

                submitBtn.textContent = tr('form.sentBtn', 'Pesan Terkirim! ✓');
                submitBtn.style.background = '#3ECF8E';
                setFormStatus(
                    statusEl,
                    tr('form.sentStatus', 'Pesan berhasil dikirim ke email saya. Terima kasih sudah menghubungi!'),
                    'is-success'
                );
                contactForm.reset();

                setTimeout(() => {
                    submitBtn.textContent = tr('form.submit', 'Kirim Pesan');
                    submitBtn.style.background = '';
                }, 3500);
            } catch (err) {
                console.error('[main.js] Contact form submission failed:', err);
                submitBtn.textContent = tr('form.submit', 'Kirim Pesan');
                setFormStatus(
                    statusEl,
                    tr('form.errorStatus', 'Pengiriman sedang terkendala. Silakan coba lagi atau hubungi via WhatsApp.'),
                    'is-error'
                );
            } finally {
                submitBtn.disabled = false;
            }
        });
    };

    initPreloader();
    initSmoothScroll();
    initPointerEffects();
    initScrollAnimations();
    initNavigation();
    initContactForm();
})();
