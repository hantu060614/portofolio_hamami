/**
 * three-scene.js - 3D PlayStation Symbols Hero Scene
 *
 * Renders interactive floating 3D PlayStation shapes in the hero section.
 * Pointer events are scoped to hero visibility so they never interfere with
 * lower sections (like the About lanyard or Contact form).
 */

(() => {
    'use strict';

    const showHeroFallback = () => {
        const fallback = document.getElementById('hero-fallback');
        if (!fallback) return;
        fallback.classList.remove('sr-only');
        fallback.style.display = 'block';
    };

    const getPointerCoords = (event) => {
        if (event.touches && event.touches.length > 0) {
            return { x: event.touches[0].clientX, y: event.touches[0].clientY };
        }
        if (typeof event.clientX === 'number' && typeof event.clientY === 'number') {
            return { x: event.clientX, y: event.clientY };
        }
        return null;
    };

    const createSymbolGeometries = () => {
        const extrudeSettings = {
            depth: 0.3,
            bevelEnabled: true,
            bevelSegments: 4,
            steps: 1,
            bevelSize: 0.05,
            bevelThickness: 0.05,
        };

        // Triangle
        const triShape = new THREE.Shape();
        triShape.moveTo(0, 0.8);
        triShape.lineTo(0.7, -0.4);
        triShape.lineTo(-0.7, -0.4);
        triShape.closePath();

        const triHole = new THREE.Path();
        triHole.moveTo(0, 0.4);
        triHole.lineTo(-0.4, -0.2);
        triHole.lineTo(0.4, -0.2);
        triHole.closePath();
        triShape.holes.push(triHole);

        const triGeo = new THREE.ExtrudeGeometry(triShape, extrudeSettings);
        triGeo.translate(0, 0, -0.15);

        // Circle
        const circGeo = new THREE.TorusGeometry(0.6, 0.15, 16, 64);

        // Cross
        const crossShape = new THREE.Shape();
        const cw = 0.2;
        const cl = 0.6;
        crossShape.moveTo(-cw, cl);
        crossShape.lineTo(cw, cl);
        crossShape.lineTo(cw, cw);
        crossShape.lineTo(cl, cw);
        crossShape.lineTo(cl, -cw);
        crossShape.lineTo(cw, -cw);
        crossShape.lineTo(cw, -cl);
        crossShape.lineTo(-cw, -cl);
        crossShape.lineTo(-cw, -cw);
        crossShape.lineTo(-cl, -cw);
        crossShape.lineTo(-cl, cw);
        crossShape.lineTo(-cw, cw);
        crossShape.closePath();

        const crossGeo = new THREE.ExtrudeGeometry(crossShape, extrudeSettings);
        crossGeo.translate(0, 0, -0.15);
        crossGeo.rotateZ(Math.PI / 4);

        // Square
        const sqShape = new THREE.Shape();
        const s = 0.6;
        const r = 0.1;
        sqShape.moveTo(-s, s - r);
        sqShape.quadraticCurveTo(-s, s, -s + r, s);
        sqShape.lineTo(s - r, s);
        sqShape.quadraticCurveTo(s, s, s, s - r);
        sqShape.lineTo(s, -s + r);
        sqShape.quadraticCurveTo(s, -s, s - r, -s);
        sqShape.lineTo(-s + r, -s);
        sqShape.quadraticCurveTo(-s, -s, -s, -s + r);
        sqShape.closePath();

        const sqHole = new THREE.Path();
        const sh = 0.35;
        const rh = 0.05;
        sqHole.moveTo(-sh, sh - rh);
        sqHole.lineTo(-sh, -sh + rh);
        sqHole.quadraticCurveTo(-sh, -sh, -sh + rh, -sh);
        sqHole.lineTo(sh - rh, -sh);
        sqHole.quadraticCurveTo(sh, -sh, sh, -sh + rh);
        sqHole.lineTo(sh, sh - rh);
        sqHole.quadraticCurveTo(sh, sh, sh - rh, sh);
        sqHole.lineTo(-sh + rh, sh);
        sqHole.quadraticCurveTo(-sh, sh, -sh, sh - rh);
        sqShape.holes.push(sqHole);

        const sqGeo = new THREE.ExtrudeGeometry(sqShape, extrudeSettings);
        sqGeo.translate(0, 0, -0.15);

        return { triGeo, circGeo, crossGeo, sqGeo };
    };

    const initThreeScene = () => {
        if (typeof THREE === 'undefined') {
            showHeroFallback();
            return;
        }

        try {
            const canvas = document.getElementById('three-canvas');
            const heroSection = document.getElementById('hero');
            if (!canvas || !heroSection) return;

            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
            camera.position.z = 12;

            const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth <= 768 ? 1.5 : 2));
            renderer.outputEncoding = THREE.sRGBEncoding;
            renderer.toneMapping = THREE.ACESFilmicToneMapping;

            // --- Lighting ---
            scene.add(new THREE.AmbientLight(0xffffff, 0.6));

            const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
            keyLight.position.set(-5, 5, 5);
            scene.add(keyLight);

            const rimLight = new THREE.PointLight(0x0070D1, 3.0);
            rimLight.position.set(5, -2, -3);
            scene.add(rimLight);

            const pmremGenerator = new THREE.PMREMGenerator(renderer);
            pmremGenerator.compileEquirectangularShader();
            scene.environment = pmremGenerator.fromScene(new THREE.Scene()).texture;

            // --- Symbols Group ---
            const symbolsGroup = new THREE.Group();
            scene.add(symbolsGroup);

            const symbols = [];
            const baseSymbolMat = new THREE.MeshPhysicalMaterial({
                color: 0x0070D1,
                emissive: 0x2E6DB4,
                emissiveIntensity: 0.1,
                roughness: 0.1,
                metalness: 0.3,
                clearcoat: 1.0,
                clearcoatRoughness: 0.1,
                transmission: 0.2,
                thickness: 0.5,
            });

            const addSymbol = (geo, x, y, z, rotSpeedX, rotSpeedY, floatPhase) => {
                const mesh = new THREE.Mesh(geo, baseSymbolMat.clone());
                mesh.position.set(x, y, z);
                mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
                mesh.userData = {
                    baseY: y,
                    rotX: rotSpeedX,
                    rotY: rotSpeedY,
                    phase: floatPhase,
                    targetScale: 1,
                };
                symbolsGroup.add(mesh);
                symbols.push(mesh);
            };

            const { triGeo, circGeo, crossGeo, sqGeo } = createSymbolGeometries();
            addSymbol(triGeo, 0, 2.5, 0, 0.01, 0.02, 0);
            addSymbol(circGeo, 2.5, 0, 1, 0.02, 0.01, Math.PI / 2);
            addSymbol(crossGeo, 0, -2.5, 0, -0.015, -0.02, Math.PI);
            addSymbol(sqGeo, -2.5, 0, -1, 0.02, -0.015, Math.PI * 1.5);

            const applyResponsivePose = (animateTransition = false) => {
                const mobile = window.innerWidth <= 1024;
                const extraSmall = window.innerWidth <= 480;
                const targetX = mobile ? 0 : 3.5;
                const targetY = mobile ? -1 : 0;
                const s = mobile ? (extraSmall ? 0.45 : 0.6) : 1;

                if (animateTransition && typeof gsap !== 'undefined') {
                    gsap.to(symbolsGroup.position, { x: targetX, y: targetY, duration: 0.5 });
                    gsap.to(symbolsGroup.scale, { x: s, y: s, z: s, duration: 0.5 });
                } else {
                    symbolsGroup.position.set(targetX, targetY, 0);
                    symbolsGroup.scale.set(s, s, s);
                }
            };
            applyResponsivePose(false);

            // --- Particles ---
            const particlesCount = 80;
            const posArray = new Float32Array(particlesCount * 3);
            for (let i = 0; i < posArray.length; i++) {
                posArray[i] = (Math.random() - 0.5) * 20;
            }
            const particlesGeo = new THREE.BufferGeometry();
            particlesGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
            const particlesMat = new THREE.PointsMaterial({
                size: 0.08,
                color: 0x4A90D9,
                transparent: true,
                opacity: 0.6,
                blending: THREE.AdditiveBlending,
            });
            const particlesMesh = new THREE.Points(particlesGeo, particlesMat);
            scene.add(particlesMesh);

            // --- Scoped Interaction Logic ---
            const raycaster = new THREE.Raycaster();
            const mouse = new THREE.Vector2();
            const scratchScale = new THREE.Vector3();

            let isVisible = true;
            let hoveredMesh = null;
            let mouseX = 0;
            let mouseY = 0;
            let baseRotationX = 0;
            let baseRotationY = 0;
            let isDragging = false;
            let dragStartX = 0;
            let dragStartY = 0;
            let inertiaX = 0;
            let inertiaY = 0;

            const onPointerMove = (e) => {
                if (!isVisible) return;
                const coords = getPointerCoords(e);
                if (!coords) return;

                const halfW = window.innerWidth / 2;
                const halfH = window.innerHeight / 2;
                mouseX = (coords.x - halfW) / halfW;
                mouseY = (coords.y - halfH) / halfH;

                if (isDragging) {
                    const deltaX = coords.x - dragStartX;
                    const deltaY = coords.y - dragStartY;
                    inertiaY = deltaX * 0.005;
                    inertiaX = deltaY * 0.005;
                    baseRotationY += inertiaY;
                    baseRotationX += inertiaX;
                    dragStartX = coords.x;
                    dragStartY = coords.y;
                }

                // Only raycast hover when hovering directly inside the hero section
                if (e.target && !heroSection.contains(e.target)) {
                    if (hoveredMesh) {
                        hoveredMesh.userData.targetScale = 1;
                        gsap.to(hoveredMesh.material, { emissiveIntensity: 0.1, duration: 0.3 });
                        hoveredMesh = null;
                        heroSection.style.cursor = 'auto';
                    }
                    return;
                }

                mouse.x = (coords.x / window.innerWidth) * 2 - 1;
                mouse.y = -(coords.y / window.innerHeight) * 2 + 1;
                raycaster.setFromCamera(mouse, camera);

                const intersects = raycaster.intersectObjects(symbols);
                const nextHover = intersects.length > 0 ? intersects[0].object : null;

                if (hoveredMesh && hoveredMesh !== nextHover) {
                    hoveredMesh.userData.targetScale = 1;
                    gsap.to(hoveredMesh.material, { emissiveIntensity: 0.1, duration: 0.3 });
                }

                if (nextHover) {
                    nextHover.userData.targetScale = 1.2;
                    if (nextHover !== hoveredMesh) {
                        gsap.to(nextHover.material, { emissiveIntensity: 1.0, duration: 0.3 });
                    }
                    heroSection.style.cursor = 'pointer';
                } else {
                    heroSection.style.cursor = 'auto';
                }

                hoveredMesh = nextHover;
            };

            const onPointerDown = (e) => {
                if (!isVisible) return;
                const coords = getPointerCoords(e);
                if (!coords) return;

                isDragging = true;
                dragStartX = coords.x;
                dragStartY = coords.y;

                mouse.x = (coords.x / window.innerWidth) * 2 - 1;
                mouse.y = -(coords.y / window.innerHeight) * 2 + 1;
                raycaster.setFromCamera(mouse, camera);

                const intersects = raycaster.intersectObjects(symbols);
                if (intersects.length > 0) {
                    const obj = intersects[0].object;
                    gsap.to(obj.rotation, {
                        x: obj.rotation.x + Math.PI * 2,
                        y: obj.rotation.y + Math.PI * 2,
                        duration: 1,
                        ease: 'power2.out',
                    });
                    gsap.to(obj.material, { emissiveIntensity: 3.0, duration: 0.2, yoyo: true, repeat: 1 });
                }
            };

            const onPointerUp = () => {
                isDragging = false;
            };

            heroSection.addEventListener('mousedown', onPointerDown);
            heroSection.addEventListener('touchstart', onPointerDown, { passive: true });
            window.addEventListener('mousemove', onPointerMove);
            window.addEventListener('mouseup', onPointerUp);
            window.addEventListener('mouseleave', onPointerUp);
            window.addEventListener('touchend', onPointerUp);

            window.addEventListener('resize', () => {
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
                renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth <= 768 ? 1.5 : 2));
                applyResponsivePose(true);
            });

            const observer = new IntersectionObserver((entries) => {
                isVisible = entries[0].isIntersecting;
                if (!isVisible) {
                    isDragging = false;
                }
            });
            observer.observe(heroSection);

            // --- Animation Loop ---
            const clock = new THREE.Clock();
            const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

            const animate = () => {
                requestAnimationFrame(animate);
                if (!isVisible || document.hidden) return;

                const elapsedTime = clock.getElapsedTime();

                if (!prefersReducedMotion) {
                    for (let i = 0; i < symbols.length; i++) {
                        const sym = symbols[i];
                        sym.rotation.x += sym.userData.rotX;
                        sym.rotation.y += sym.userData.rotY;
                        sym.position.y = sym.userData.baseY + Math.sin(elapsedTime * 2 + sym.userData.phase) * 0.3;

                        const ts = sym.userData.targetScale;
                        scratchScale.set(ts, ts, ts);
                        sym.scale.lerp(scratchScale, 0.1);
                    }

                    const targetX = mouseX * 0.5;
                    const targetY = mouseY * 0.5;

                    if (!isDragging) {
                        inertiaX *= 0.95;
                        inertiaY *= 0.95;
                        baseRotationX += inertiaX;
                        baseRotationY += inertiaY;
                        baseRotationX += -baseRotationX * 0.02;
                        baseRotationY += -baseRotationY * 0.02;
                    }

                    symbolsGroup.rotation.y += 0.1 * (baseRotationY + targetX - symbolsGroup.rotation.y);
                    symbolsGroup.rotation.x += 0.1 * (baseRotationX + targetY - symbolsGroup.rotation.x);
                    particlesMesh.rotation.y = elapsedTime * 0.02;
                }

                renderer.render(scene, camera);
            };

            animate();
        } catch (err) {
            console.error('[three-scene.js] Initialization failed:', err);
            showHeroFallback();
        }
    };

    window.addEventListener('load', () => {
        setTimeout(initThreeScene, 80);
    });
})();
