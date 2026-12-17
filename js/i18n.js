/**
 * i18n.js - Bilingual Auto-Detection & Language Switcher (ID / EN)
 *
 * Automatically detects the visitor's browser language on first visit:
 * - Indonesian browsers ('id', 'id-ID', etc.) -> Full Indonesian
 * - All other browsers -> Full English
 * Visitors can also switch manually anytime via the ID | EN navbar toggle.
 */

(() => {
    'use strict';

    const STORAGE_KEY = 'portfolio-lang';

    const TRANSLATIONS = {
        id: {
            'meta.title': 'Hamami Hamzah | IT Explorer & Software Engineer',
            'meta.desc': 'Portofolio Hamami Hamzah — mengeksplorasi teknologi terkini, membangun pengalaman digital, dan mendalami keamanan siber.',

            'nav.about': 'Tentang',
            'nav.skills': 'Keahlian',
            'nav.projects': 'Proyek',
            'nav.experience': 'Pengalaman',
            'nav.contact': 'Kontak',

            'hero.greeting': 'Halo, Saya',
            'hero.roleMain': 'IT EXPLORER',
            'hero.roleSub': '& DEVELOPER',
            'hero.bio': 'Seorang penggiat dunia teknologi yang berfokus pada pengembangan pengalaman digital modern, arsitektur sistem yang rapi, serta keamanan siber untuk membangun dan melindungi solusi digital.',
            'hero.ctaProjects': 'Lihat Proyek Saya',
            'hero.ctaContact': 'Hubungi Saya',
            'hero.scroll': 'Gulir ke Bawah',

            'about.prefix': 'TENTANG',
            'about.accent': 'SAYA',
            'about.bio': 'Saya adalah seorang penggiat IT yang memiliki semangat untuk membangun pengalaman digital yang mulus. Perjalanan saya mencakup eksplorasi teknologi yang terus berkembang, mulai dari merancang antarmuka frontend yang responsif hingga memahami cara mengamankannya.',
            'about.statYears': 'Tahun Pengalaman',
            'about.statProjects': 'Proyek',
            'about.statAwards': 'Penghargaan',
            'about.downloadCv': 'Unduh CV',

            'skills.badge': 'INVENTARIS SISTEM',
            'skills.title': 'Keahlian Saya',
            'skills.desc': 'Koleksi teknologi, framework, dan tools yang saya gunakan untuk merancang dan membangun ekosistem digital yang tangguh.',
            'skills.catFrontend': 'Frontend',
            'skills.count6': '6 Teknologi',
            'skills.catBackend': 'Backend',
            'skills.count4': '4 Teknologi',
            'skills.catTools': 'Tools Lainnya',

            'projects.title': 'Semua Proyek Saya',
            'projects.p1Title': 'Web Desa Astapada',
            'projects.p1Desc': 'Sistem informasi desa berbasis React dan Supabase dengan fitur peta interaktif, layanan pengaduan warga, dan manajemen konten.',
            'projects.p2Title': 'Web Company Profile PT. MarisuksesGemilang',
            'projects.p2Desc': 'Website profil perusahaan PT. MarisuksesGemilang dengan fitur katalog produk, profil perusahaan, dan informasi kontak.',
            'projects.p3Title': 'Web Portofolio',
            'projects.p3Desc': 'Website portofolio pribadi bertema futuristik dengan elemen 3D interaktif, showcase proyek, pengalaman, dan kontak.',
            'projects.viewDetail': 'Lihat Detail',

            'exp.title': 'Pengalaman',
            'exp.e1Role': 'Junior Frontend Developer',
            'exp.e1Desc': 'Bertanggung jawab dalam pengembangan dan pemeliharaan website perusahaan, serta membantu pengembangan di bagian frontend saat magang.',
            'exp.e2Role': 'Junior Web Developer',
            'exp.e2Desc': 'Membantu membuat website layanan desa agar lebih modern, informatif, dan mudah diakses oleh masyarakat.',

            'contact.title': 'Mari Terhubung',
            'contact.available': 'Tersedia untuk Proyek IT & Kolaborasi',
            'contact.heading': 'Mari bangun sesuatu bersama.',
            'contact.desc': 'Tertarik berkolaborasi untuk pengembangan website, aplikasi, atau kebutuhan sistem IT lainnya? Hubungi saya langsung melalui kanal di bawah atau kirim pesan lewat formulir.',
            'contact.waDesc': 'Chat langsung untuk kerja sama & diskusi cepat',
            'contact.waHref': 'https://wa.me/6285194263285?text=Halo%20Hamami%2C%20saya%20tertarik%20untuk%20berdiskusi%20tentang%20kerja%20sama%20project%20IT.',
            'contact.ghDesc': '@hantu060614 • Lihat proyek & source code',
            'contact.igDesc': '@hamyhmz_403 • Terhubung & kirim DM',

            'form.eyebrow': '△ PESAN LANGSUNG ○',
            'form.title': 'Kirim Pesan ke Email',
            'form.name': 'Nama',
            'form.email': 'Email',
            'form.message': 'Pesan',
            'form.submit': 'Kirim Pesan',
            'form.sending': 'Mengirim Pesan...',
            'form.sentBtn': 'Pesan Terkirim! ✓',
            'form.sentStatus': 'Pesan berhasil dikirim ke email saya. Terima kasih sudah menghubungi!',
            'form.missingFields': 'Mohon lengkapi nama, email, dan pesan terlebih dahulu.',
            'form.fileProtocol': 'Pengiriman email butuh server HTTP/HTTPS (GitHub Pages atau localhost). Silakan hubungi via WhatsApp.',
            'form.errorStatus': 'Pengiriman sedang terkendala. Silakan coba lagi atau hubungi langsung lewat WhatsApp.',

            'footer.rights': '© 2026 Hamami Hamzah. Hak cipta dilindungi.',
            'footer.top': '↑ Atas',
        },

        en: {
            'meta.title': 'Hamami Hamzah | IT Explorer & Software Engineer',
            'meta.desc': 'Portfolio of Hamami Hamzah — exploring emerging technologies, building seamless digital experiences, and diving into cybersecurity.',

            'nav.about': 'About',
            'nav.skills': 'Skills',
            'nav.projects': 'Projects',
            'nav.experience': 'Experience',
            'nav.contact': 'Contact',

            'hero.greeting': "Hello, I'm",
            'hero.roleMain': 'IT EXPLORER',
            'hero.roleSub': '& DEVELOPER',
            'hero.bio': 'A technology enthusiast focused on crafting modern digital experiences, clean system architectures, and cybersecurity — continuously learning to understand, build, and protect.',
            'hero.ctaProjects': 'Explore My Projects',
            'hero.ctaContact': 'Contact Me',
            'hero.scroll': 'Scroll Down',

            'about.prefix': 'ABOUT',
            'about.accent': 'ME',
            'about.bio': 'I am an IT enthusiast passionate about building seamless digital experiences. My journey spans exploring evolving technologies, from crafting responsive frontend interfaces to securing the systems behind them.',
            'about.statYears': 'Years Experience',
            'about.statProjects': 'Projects',
            'about.statAwards': 'Awards',
            'about.downloadCv': 'Download CV',

            'skills.badge': 'SYSTEM INVENTORY',
            'skills.title': 'My Skills',
            'skills.desc': 'A collection of technologies, frameworks, and tools I use to design and build resilient digital ecosystems.',
            'skills.catFrontend': 'Frontend',
            'skills.count6': '6 Technologies',
            'skills.catBackend': 'Backend',
            'skills.count4': '4 Technologies',
            'skills.catTools': 'Other Tools',

            'projects.title': 'All My Projects',
            'projects.p1Title': 'Astapada Village Web',
            'projects.p1Desc': 'A React and Supabase-powered village information system featuring interactive maps, citizen reporting services, and content management.',
            'projects.p2Title': 'PT. MarisuksesGemilang Profile',
            'projects.p2Desc': 'Corporate company profile website for PT. MarisuksesGemilang featuring a product catalog, company overview, and contact info.',
            'projects.p3Title': 'Portfolio Website',
            'projects.p3Desc': 'A futuristic personal portfolio featuring interactive 3D elements, project showcases, work experience, and direct contact.',
            'projects.viewDetail': 'Live Demo',

            'exp.title': 'Experience',
            'exp.e1Role': 'Junior Frontend Developer',
            'exp.e1Desc': 'Responsible for developing and maintaining the company website, as well as supporting frontend engineering tasks during my internship.',
            'exp.e2Role': 'Junior Web Developer',
            'exp.e2Desc': 'Helped build a modern, accessible public service web platform for the Astapada Village community.',

            'contact.title': "Let's Connect",
            'contact.available': 'Available for IT Projects & Collaboration',
            'contact.heading': "Let's build something together.",
            'contact.desc': 'Interested in collaborating on web development, applications, or IT solutions? Reach out directly via the channels below or send a message through the form.',
            'contact.waDesc': 'Direct chat for collaborations & quick discussions',
            'contact.waHref': 'https://wa.me/6285194263285?text=Hi%20Hamami%2C%20I%20would%20like%20to%20discuss%20an%20IT%20project%20collaboration.',
            'contact.ghDesc': '@hantu060614 • Explore repositories & source code',
            'contact.igDesc': '@hamyhmz_403 • Connect & send a DM',

            'form.eyebrow': '△ DIRECT MESSAGE ○',
            'form.title': 'Send a Message via Email',
            'form.name': 'Name',
            'form.email': 'Email',
            'form.message': 'Message',
            'form.submit': 'Send Message',
            'form.sending': 'Sending Message...',
            'form.sentBtn': 'Message Sent! ✓',
            'form.sentStatus': 'Your message has been sent to my email. Thanks for reaching out!',
            'form.missingFields': 'Please fill in your name, email, and message first.',
            'form.fileProtocol': 'Email submission requires an HTTP/HTTPS server (GitHub Pages or localhost). Please reach out via WhatsApp.',
            'form.errorStatus': 'Unable to send right now. Please try again or reach out directly via WhatsApp.',

            'footer.rights': '© 2026 Hamami Hamzah. All rights reserved.',
            'footer.top': '↑ Top',
        },
    };

    const detectDefaultLang = () => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved === 'id' || saved === 'en') return saved;
        } catch {
            // Ignore storage errors in restricted browsing modes
        }

        const browserLangs = navigator.languages && navigator.languages.length
            ? navigator.languages
            : [navigator.language || 'en'];

        const prefersIndonesian = browserLangs.some((code) =>
            String(code).toLowerCase().startsWith('id')
        );
        return prefersIndonesian ? 'id' : 'en';
    };

    let currentLang = detectDefaultLang();

    const t = (key) => {
        const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.en;
        return dict[key] || TRANSLATIONS.en[key] || key;
    };

    const applyLanguage = (lang, persist = false) => {
        currentLang = lang === 'id' ? 'id' : 'en';
        document.documentElement.lang = currentLang;

        if (persist) {
            try {
                localStorage.setItem(STORAGE_KEY, currentLang);
            } catch {
                // Ignore storage errors
            }
        }

        document.title = t('meta.title');
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc) metaDesc.setAttribute('content', t('meta.desc'));

        document.querySelectorAll('[data-i18n]').forEach((el) => {
            const key = el.getAttribute('data-i18n');
            if (key) el.textContent = t(key);
        });

        const waLink = document.getElementById('whatsapp-channel-link');
        if (waLink) waLink.setAttribute('href', t('contact.waHref'));

        document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
            const btnLang = btn.getAttribute('data-lang-btn');
            const isActive = btnLang === currentLang;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });
    };

    const initLanguageSwitcher = () => {
        applyLanguage(currentLang, false);

        document.querySelectorAll('[data-lang-btn]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const chosen = btn.getAttribute('data-lang-btn');
                if (chosen && chosen !== currentLang) {
                    applyLanguage(chosen, true);
                }
            });
        });
    };

    window.PortfolioI18n = {
        getLang: () => currentLang,
        setLang: (lang) => applyLanguage(lang, true),
        t,
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initLanguageSwitcher);
    } else {
        initLanguageSwitcher();
    }
})();
