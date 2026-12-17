/**
 * lanyard.js - Interactive 3D Lanyard & ID Card
 *
 * Clean, deterministic Verlet rope + rigid ID card simulation anchored under
 * the "ABOUT ME" underline on desktop and centered inside the mobile wrapper.
 */

(() => {
    'use strict';

    const CONFIG = {
        ROPE_LENGTH: 1.5,
        ROPE_SEGMENTS: 10,
        STRAP_HALF_WIDTH: 0.14,
        DAMPING_LINEAR: 0.97,
        DAMPING_ANGULAR: 0.94,
        DRAG_STIFFNESS: 0.45,
        CONSTRAINT_ITERATIONS: 20,
        MAX_VELOCITY: 0.25,
        MAX_SWING_ANGLE: Math.PI / 2.4,
        GRAVITY: -20.0,
        FIXED_DT: 1 / 60,
        CARD_WIDTH: 1.8,
        CARD_HEIGHT: 2.52,
        CARD_DEPTH: 0.02,
        CORNER_RADIUS: 0.08,
        DESKTOP_BREAKPOINT: 1024,
        CLICK_MAX_DRAG_PX: 10,
    };

    const showLanyardFallback = () => {
        const fallback = document.querySelector('.lanyard-fallback');
        if (!fallback) return;
        fallback.classList.remove('sr-only');
        fallback.style.position = 'relative';
    };

    const getPointerCoords = (event) => {
        if (event.touches && event.touches.length > 0) {
            return { x: event.touches[0].clientX, y: event.touches[0].clientY };
        }
        if (event.changedTouches && event.changedTouches.length > 0) {
            return { x: event.changedTouches[0].clientX, y: event.changedTouches[0].clientY };
        }
        if (typeof event.clientX === 'number' && typeof event.clientY === 'number') {
            return { x: event.clientX, y: event.clientY };
        }
        return null;
    };

    const createRoundedRectShape = (width, height, radius) => {
        const shape = new THREE.Shape();
        const x = -width / 2;
        const y = -height / 2;

        shape.moveTo(x, y + radius);
        shape.lineTo(x, y + height - radius);
        shape.quadraticCurveTo(x, y + height, x + radius, y + height);
        shape.lineTo(x + width - radius, y + height);
        shape.quadraticCurveTo(x + width, y + height, x + width, y + height - radius);
        shape.lineTo(x + width, y + radius);
        shape.quadraticCurveTo(x + width, y, x + width - radius, y);
        shape.lineTo(x + radius, y);
        shape.quadraticCurveTo(x, y, x, y + radius);
        return shape;
    };

    const createFrontTexture = (imgObj = null) => {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 716;
        const ctx = canvas.getContext('2d');

        if (imgObj) {
            const imgAspect = imgObj.width / imgObj.height;
            const canvasAspect = canvas.width / canvas.height;
            let drawWidth, drawHeight, offsetX = 0, offsetY = 0;

            if (imgAspect > canvasAspect) {
                drawHeight = canvas.height;
                drawWidth = imgObj.width * (canvas.height / imgObj.height);
                offsetX = (canvas.width - drawWidth) / 2;
            } else {
                drawWidth = canvas.width;
                drawHeight = imgObj.height * (canvas.width / imgObj.width);
                offsetY = (canvas.height - drawHeight) / 2;
            }
            ctx.drawImage(imgObj, offsetX, offsetY, drawWidth, drawHeight);
        } else {
            const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
            grad.addColorStop(0, '#141C2F');
            grad.addColorStop(1, '#0B0F1A');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.fillStyle = 'rgba(0, 112, 209, 0.1)';
            ctx.font = '200px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('HH', canvas.width / 2, canvas.height / 2 + 70);
        }

        const overlayGrad = ctx.createLinearGradient(0, canvas.height - 250, 0, canvas.height);
        overlayGrad.addColorStop(0, 'rgba(11, 15, 26, 0)');
        overlayGrad.addColorStop(0.5, 'rgba(11, 15, 26, 0.8)');
        overlayGrad.addColorStop(1, 'rgba(11, 15, 26, 1)');
        ctx.fillStyle = overlayGrad;
        ctx.fillRect(0, canvas.height - 250, canvas.width, 250);

        ctx.fillStyle = '#F2F5FA';
        ctx.textAlign = 'center';
        ctx.font = 'bold 36px sans-serif';
        ctx.fillText('Hamami Hamzah', canvas.width / 2, canvas.height - 80);

        ctx.fillStyle = '#4A90D9';
        ctx.font = '22px sans-serif';
        ctx.fillText('Full-Stack Developer & IT Explorer', canvas.width / 2, canvas.height - 45);

        ctx.fillStyle = 'rgba(242, 245, 250, 0.5)';
        ctx.font = '16px sans-serif';
        ctx.fillText('△ ○ ✕ □', canvas.width / 2, canvas.height - 20);

        ctx.strokeStyle = '#0070D1';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

        const texture = new THREE.CanvasTexture(canvas);
        texture.encoding = THREE.sRGBEncoding;
        return texture;
    };

    const drawRoundedRect = (ctx, x, y, width, height, radius) => {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    };

    const createBackTexture = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 716;
        const ctx = canvas.getContext('2d');

        // Base surface matching PS5 palette
        ctx.fillStyle = '#0F1626';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, 'rgba(0, 112, 209, 0.22)');
        gradient.addColorStop(1, 'rgba(11, 15, 26, 0.92)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.strokeStyle = '#0070D1';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

        // Header badge
        ctx.fillStyle = '#4A90D9';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('△  IDENTITY VERIFIED  ○', canvas.width / 2, 66);

        ctx.fillStyle = '#F2F5FA';
        ctx.font = 'bold 34px sans-serif';
        ctx.fillText('DEVELOPER PASS', canvas.width / 2, 110);

        // Subtle divider
        ctx.strokeStyle = 'rgba(74, 144, 217, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(48, 134);
        ctx.lineTo(canvas.width - 48, 134);
        ctx.stroke();

        // Section 1: Core Focus (non-redundant with Skills / Contact)
        ctx.fillStyle = '#8FA0BF';
        ctx.font = 'bold 17px sans-serif';
        ctx.fillText('CORE FOCUS', canvas.width / 2, 174);

        const focusAreas = [
            'Web & App Architecture',
            'Cybersecurity & Defense',
            'Interactive 3D & UI/UX',
        ];
        focusAreas.forEach((label, i) => {
            const boxY = 196 + i * 62;
            drawRoundedRect(ctx, 56, boxY, canvas.width - 112, 46, 12);
            ctx.fillStyle = 'rgba(20, 28, 47, 0.9)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(74, 144, 217, 0.35)';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.fillStyle = '#F2F5FA';
            ctx.font = '600 20px sans-serif';
            ctx.fillText(label, canvas.width / 2, boxY + 30);
        });

        // Section 2: Pass Metadata
        const metaRows = [
            ['ROLE', 'IT Explorer'],
            ['BASE', 'Indonesia (WIB)'],
            ['STATUS', 'Open for Collab'],
        ];
        metaRows.forEach(([key, val], i) => {
            const rowY = 428 + i * 44;
            ctx.textAlign = 'left';
            ctx.fillStyle = '#8FA0BF';
            ctx.font = 'bold 17px monospace';
            ctx.fillText(key, 64, rowY);

            ctx.textAlign = 'right';
            ctx.fillStyle = key === 'STATUS' ? '#3ECF8E' : '#F2F5FA';
            ctx.font = 'bold 19px sans-serif';
            ctx.fillText(val, canvas.width - 64, rowY);
        });

        // Futuristic Barcode + Pass ID footer
        const barPattern = [4, 2, 6, 2, 3, 5, 2, 4, 2, 6, 3, 2, 5, 2, 4, 3, 2, 6, 2, 4, 3, 5, 2, 4];
        const barcodeWidth = barPattern.reduce((sum, w) => sum + w + 3, 0);
        let cursorX = (canvas.width - barcodeWidth) / 2;

        ctx.fillStyle = 'rgba(242, 245, 250, 0.85)';
        barPattern.forEach((barW) => {
            ctx.fillRect(cursorX, 576, barW, 44);
            cursorX += barW + 3;
        });

        ctx.textAlign = 'center';
        ctx.fillStyle = '#F2F5FA';
        ctx.font = 'bold 19px monospace';
        ctx.fillText('ID: DEV-2026-001', canvas.width / 2, 650);

        ctx.fillStyle = 'rgba(242, 245, 250, 0.5)';
        ctx.font = '16px sans-serif';
        ctx.fillText('△ ○ ✕ □', canvas.width / 2, 684);

        const texture = new THREE.CanvasTexture(canvas);
        texture.encoding = THREE.sRGBEncoding;
        return texture;
    };

    const createStrapTexture = (maxAnisotropy) => {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 1024;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#0A0A0A';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.strokeStyle = '#222222';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(8, 1024);
        ctx.moveTo(120, 0);
        ctx.lineTo(120, 1024);
        ctx.stroke();

        ctx.fillStyle = '#F5F5F5';
        ctx.font = 'bold 46px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.save();
        ctx.translate(64, 512);
        ctx.rotate(Math.PI / 2);
        ctx.fillText('SECGHOST  •  SECGHOST  •  SECGHOST', 0, 0);
        ctx.restore();

        const texture = new THREE.CanvasTexture(canvas);
        texture.encoding = THREE.sRGBEncoding;
        texture.wrapS = THREE.ClampToEdgeWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = maxAnisotropy;
        return texture;
    };

    const createRibbonGeometry = (segments) => {
        const geo = new THREE.BufferGeometry();
        const numVertices = (segments + 1) * 2;
        const positions = new Float32Array(numVertices * 3);
        const uvs = new Float32Array(numVertices * 2);
        const indices = [];

        for (let i = 0; i < segments; i++) {
            const v1 = i * 2;
            const v2 = i * 2 + 1;
            const v3 = (i + 1) * 2;
            const v4 = (i + 1) * 2 + 1;
            indices.push(v1, v3, v2);
            indices.push(v2, v3, v4);
        }

        // Map v=1 at the top (i=0) down to v=0 at the bottom (i=segments)
        // so CanvasTexture (flipY=true) renders upright and un-mirrored.
        for (let i = 0; i <= segments; i++) {
            const v = 1 - i / segments;
            uvs[i * 4 + 0] = 0;
            uvs[i * 4 + 1] = v;
            uvs[i * 4 + 2] = 1;
            uvs[i * 4 + 3] = v;
        }

        geo.setIndex(indices);
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geo.computeVertexNormals();
        return geo;
    };

    const initLanyard = () => {
        if (typeof THREE === 'undefined') {
            showLanyardFallback();
            return;
        }

        try {
            const container = document.getElementById('lanyard-container');
            const canvas = document.getElementById('lanyard-canvas');
            const aboutMeSpan = document.getElementById('aboutMe');
            const aboutUnderline = document.getElementById('about-underline');
            const emptyCol = document.querySelector('.about-empty-col');

            if (!container || !canvas || !aboutMeSpan) {
                showLanyardFallback();
                return;
            }

            const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const segmentLength = CONFIG.ROPE_LENGTH / CONFIG.ROPE_SEGMENTS;
            const TOTAL_LANYARD_WORLD_H = CONFIG.ROPE_LENGTH + 0.25 + CONFIG.CARD_HEIGHT;
            const FOV_TAN_HALF = Math.tan(THREE.MathUtils.degToRad(45 / 2));

            // --- Scene, Camera & Renderer ---
            const scene = new THREE.Scene();
            const initWidth = Math.max(container.clientWidth, 1);
            const initHeight = Math.max(container.clientHeight, 1);

            const camera = new THREE.PerspectiveCamera(45, initWidth / initHeight, 0.1, 100);
            camera.position.set(0, 0, 8.5);
            camera.updateMatrixWorld(true);

            const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth <= 768 ? 1.5 : 2));
            renderer.setSize(initWidth, initHeight);
            renderer.outputEncoding = THREE.sRGBEncoding;

            // --- Lighting ---
            scene.add(new THREE.AmbientLight(0xffffff, 0.8));

            const dirLight = new THREE.DirectionalLight(0xffffff, 0.6);
            dirLight.position.set(2, 5, 4);
            scene.add(dirLight);

            const pointLight = new THREE.PointLight(0x0070D1, 1.0);
            pointLight.position.set(-2, -1, 2);
            scene.add(pointLight);

            // --- Card & Hardware ---
            const backTex = createBackTexture();
            const frontTex = createFrontTexture(null);

            const cardShape = createRoundedRectShape(CONFIG.CARD_WIDTH, CONFIG.CARD_HEIGHT, CONFIG.CORNER_RADIUS);
            const cardGeo = new THREE.ExtrudeGeometry(cardShape, {
                depth: CONFIG.CARD_DEPTH,
                bevelEnabled: true,
                bevelSegments: 2,
                steps: 1,
                bevelSize: 0.01,
                bevelThickness: 0.01,
            });
            cardGeo.translate(0, 0, -CONFIG.CARD_DEPTH / 2);

            const cardGroup = new THREE.Group();
            const pivotGroup = new THREE.Group();

            const rim = new THREE.Mesh(cardGeo, new THREE.MeshStandardMaterial({ color: 0x141C2F }));
            cardGroup.add(rim);

            const faceGeo = new THREE.PlaneGeometry(CONFIG.CARD_WIDTH, CONFIG.CARD_HEIGHT);
            const frontMat = new THREE.MeshPhysicalMaterial({
                map: frontTex,
                roughness: 0.2,
                metalness: 0.1,
                clearcoat: 0.8,
            });
            const frontFace = new THREE.Mesh(faceGeo, frontMat);
            frontFace.position.z = CONFIG.CARD_DEPTH / 2 + 0.015;
            cardGroup.add(frontFace);

            const backMat = new THREE.MeshPhysicalMaterial({
                map: backTex,
                roughness: 0.2,
                metalness: 0.1,
                clearcoat: 0.8,
            });
            const backFace = new THREE.Mesh(faceGeo, backMat);
            backFace.rotation.y = Math.PI;
            backFace.position.z = -CONFIG.CARD_DEPTH / 2 - 0.015;
            cardGroup.add(backFace);

            cardGroup.position.y = -CONFIG.CARD_HEIGHT / 2 - 0.25;
            pivotGroup.add(cardGroup);
            scene.add(pivotGroup);

            const photoImg = new Image();
            photoImg.src = 'assets/card/foto.jpg';
            photoImg.onload = () => {
                const newTex = createFrontTexture(photoImg);
                newTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
                frontFace.material.map = newTex;
                frontFace.material.needsUpdate = true;
                frontTex.dispose();
            };

            const metalMat = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, metalness: 0.9, roughness: 0.3 });
            const pinGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16);
            pinGeo.rotateX(Math.PI / 2);
            const pin = new THREE.Mesh(pinGeo, metalMat);
            scene.add(pin);

            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.015, 16, 32), metalMat);
            ring.position.y = -0.06;
            pivotGroup.add(ring);

            const clip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.2), metalMat);
            clip.position.y = -0.18;
            pivotGroup.add(clip);

            // --- Strap Mesh ---
            const strapTex = createStrapTexture(renderer.capabilities.getMaxAnisotropy());
            const strapMat = new THREE.MeshStandardMaterial({
                map: strapTex,
                side: THREE.DoubleSide,
                roughness: 0.9,
                metalness: 0.0,
                color: 0xeeeeee,
            });
            const ribbonGeo = createRibbonGeometry(CONFIG.ROPE_SEGMENTS);
            const ropeMesh = new THREE.Mesh(ribbonGeo, strapMat);
            ropeMesh.frustumCulled = false;
            scene.add(ropeMesh);

            // --- Anchor & Bounds State ---
            const anchorPos = new THREE.Vector3(0, 1.5, 0);
            const prevAnchorPos = new THREE.Vector3();
            let boundMinX = -4.0;
            let boundMaxX = 4.0;
            let isReady = false;
            let hasInitializedRope = false;
            let hasDoneEntranceSwing = false;

            const ropePoints = Array.from({ length: CONFIG.ROPE_SEGMENTS + 1 }, () => new THREE.Vector3());
            const ropeOldPoints = Array.from({ length: CONFIG.ROPE_SEGMENTS + 1 }, () => new THREE.Vector3());

            // Pre-allocated scratch vectors to avoid per-frame allocations
            const scratchRay = new THREE.Vector3();
            const scratchDir = new THREE.Vector3();
            const scratchAnchorDelta = new THREE.Vector3();
            const scratchVel = new THREE.Vector3();
            const scratchDelta = new THREE.Vector3();
            const scratchOffset = new THREE.Vector3();
            const scratchTarget = new THREE.Vector3();
            const scratchTangent = new THREE.Vector3();
            const scratchToCam = new THREE.Vector3();
            const scratchRight = new THREE.Vector3();
            const scratchQuat = new THREE.Quaternion();
            const DOWN_AXIS = new THREE.Vector3(0, -1, 0);

            const ndcToWorldZ0 = (ndcX, ndcY, outVec) => {
                scratchRay.set(ndcX, ndcY, 0.5).unproject(camera);
                scratchDir.subVectors(scratchRay, camera.position).normalize();
                const dist = -camera.position.z / scratchDir.z;
                outVec.copy(camera.position).addScaledVector(scratchDir, dist);
                outVec.z = 0;
            };

            const resetRopeToAnchor = () => {
                for (let i = 0; i <= CONFIG.ROPE_SEGMENTS; i++) {
                    ropePoints[i].set(anchorPos.x, anchorPos.y - i * segmentLength, 0);
                    ropeOldPoints[i].copy(ropePoints[i]);
                }
                pin.position.copy(anchorPos);
                pivotGroup.position.copy(ropePoints[CONFIG.ROPE_SEGMENTS]);
            };

            const updateAnchorAndBounds = () => {
                const width = container.clientWidth;
                const height = container.clientHeight;
                if (width <= 0 || height <= 0) return;

                const canvasRect = canvas.getBoundingClientRect();
                if (canvasRect.width <= 0 || canvasRect.height <= 0) return;

                const isMobile = window.innerWidth <= CONFIG.DESKTOP_BREAKPOINT;
                const slotRect = emptyCol ? emptyCol.getBoundingClientRect() : canvasRect;

                // Scale camera distance dynamically so the full lanyard + card fits cleanly
                // inside the reserved .about-empty-col slot on every screen size.
                const maxSlotPixelH = isMobile
                    ? Math.min(360, Math.max(270, slotRect.height - 24))
                    : Math.min(480, Math.max(360, slotRect.height * 0.88));
                const maxCardPixelW = isMobile ? canvasRect.width - 72 : canvasRect.width / 2 - 72;
                const widthLimitedH = (maxCardPixelW * TOTAL_LANYARD_WORLD_H) / CONFIG.CARD_WIDTH;
                const desiredPixelH = Math.max(240, Math.min(maxSlotPixelH, widthLimitedH));

                const desiredWorldH = (TOTAL_LANYARD_WORLD_H * canvasRect.height) / desiredPixelH;
                camera.position.z = desiredWorldH / (2 * FOV_TAN_HALF);
                camera.position.y = 0;
                camera.aspect = width / height;
                camera.updateProjectionMatrix();
                renderer.setSize(width, height, false);
                renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth <= 768 ? 1.5 : 2));
                camera.updateMatrixWorld(true);

                // Always anchor directly under the glowing blue underline below "ABOUT ME" / "TENTANG SAYA"
                const anchorEl = aboutUnderline || aboutMeSpan;
                const anchorRect = anchorEl.getBoundingClientRect();
                const relX = anchorRect.left + anchorRect.width / 2 - canvasRect.left;
                const relY = anchorRect.bottom - canvasRect.top;

                const ndcX = (relX / canvasRect.width) * 2 - 1;
                const ndcY = -(relY / canvasRect.height) * 2 + 1;

                prevAnchorPos.copy(anchorPos);
                ndcToWorldZ0(ndcX, ndcY, anchorPos);
                if (Number.isNaN(anchorPos.x) || Number.isNaN(anchorPos.y)) return;

                // Compute horizontal limits in world space so card stays in its designated zone
                const leftEdgePx = 20;
                const rightEdgePx = isMobile ? canvasRect.width - 20 : canvasRect.width / 2 - 36;
                const leftNdcX = (leftEdgePx / canvasRect.width) * 2 - 1;
                const rightNdcX = (rightEdgePx / canvasRect.width) * 2 - 1;

                ndcToWorldZ0(leftNdcX, 0, scratchTarget);
                const worldLeft = scratchTarget.x;
                ndcToWorldZ0(rightNdcX, 0, scratchTarget);
                const worldRight = scratchTarget.x;

                const halfCardMargin = CONFIG.CARD_WIDTH * 0.52;
                boundMinX = Math.min(anchorPos.x - 0.4, worldLeft + halfCardMargin);
                boundMaxX = Math.max(anchorPos.x + 0.4, worldRight - halfCardMargin);

                if (!isMobile && anchorPos.x > boundMaxX) {
                    anchorPos.x = boundMaxX;
                }

                if (!hasInitializedRope) {
                    resetRopeToAnchor();
                    hasInitializedRope = true;
                } else {
                    scratchAnchorDelta.subVectors(anchorPos, prevAnchorPos);
                    if (scratchAnchorDelta.length() > 1.5) {
                        resetRopeToAnchor();
                    } else if (scratchAnchorDelta.lengthSq() > 0.000001) {
                        for (let i = 0; i <= CONFIG.ROPE_SEGMENTS; i++) {
                            ropePoints[i].add(scratchAnchorDelta);
                            ropeOldPoints[i].add(scratchAnchorDelta);
                        }
                    }
                }

                isReady = true;
            };

            updateAnchorAndBounds();

            // --- Pointer & Drag Interaction ---
            const raycaster = new THREE.Raycaster();
            const mouse = new THREE.Vector2();
            const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
            const dragOffset = new THREE.Vector3();
            const mouseTarget = new THREE.Vector3();

            let isDragging = false;
            let cardFlipped = false;
            let downClientX = 0;
            let downClientY = 0;
            let maxDragDistSq = 0;

            const raycastCard = (clientX, clientY) => {
                const rect = canvas.getBoundingClientRect();
                if (rect.width <= 0 || rect.height <= 0) return false;
                mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
                mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
                raycaster.setFromCamera(mouse, camera);
                return raycaster.intersectObjects([frontFace, backFace, rim]).length > 0;
            };

            const clampTargetToBounds = (target) => {
                const minY = anchorPos.y - CONFIG.ROPE_LENGTH - 1.2;
                const maxY = anchorPos.y - 0.3;
                target.x = Math.max(boundMinX, Math.min(boundMaxX, target.x));
                target.y = Math.max(minY, Math.min(maxY, target.y));
                target.z = 0;
            };

            const onPointerDown = (e) => {
                const coords = getPointerCoords(e);
                if (!coords) return;

                downClientX = coords.x;
                downClientY = coords.y;
                maxDragDistSq = 0;

                if (raycastCard(coords.x, coords.y)) {
                    isDragging = true;
                    canvas.style.cursor = 'grabbing';
                    raycaster.ray.intersectPlane(dragPlane, mouseTarget);
                    dragOffset.copy(mouseTarget).sub(pivotGroup.position);
                }
            };

            const onPointerMove = (e) => {
                const coords = getPointerCoords(e);
                if (!coords) return;

                if (!isDragging) {
                    if (e.type === 'mousemove') {
                        canvas.style.cursor = raycastCard(coords.x, coords.y) ? 'grab' : 'default';
                    }
                    return;
                }

                const dx = coords.x - downClientX;
                const dy = coords.y - downClientY;
                maxDragDistSq = Math.max(maxDragDistSq, dx * dx + dy * dy);

                raycastCard(coords.x, coords.y);
                raycaster.ray.intersectPlane(dragPlane, mouseTarget);
                clampTargetToBounds(mouseTarget);

                if (e.cancelable) e.preventDefault();
            };

            const onPointerUp = () => {
                if (!isDragging) return;
                isDragging = false;
                canvas.style.cursor = 'grab';
            };

            const onCanvasClick = (e) => {
                // Only flip on true click/tap, never at the end of a drag
                if (maxDragDistSq > CONFIG.CLICK_MAX_DRAG_PX * CONFIG.CLICK_MAX_DRAG_PX) return;
                const coords = getPointerCoords(e);
                if (!coords) return;

                if (raycastCard(coords.x, coords.y)) {
                    cardFlipped = !cardFlipped;
                    const targetRotY = cardFlipped ? Math.PI : 0;

                    // Rotate cardGroup (not pivotGroup) so rope tilt slerp never cancels the flip
                    if (typeof gsap !== 'undefined') {
                        gsap.to(cardGroup.rotation, {
                            y: targetRotY,
                            duration: 0.75,
                            ease: 'back.out(1.4)',
                        });
                    } else {
                        cardGroup.rotation.y = targetRotY;
                    }
                }
            };

            canvas.addEventListener('mousedown', onPointerDown);
            window.addEventListener('mousemove', onPointerMove);
            window.addEventListener('mouseup', onPointerUp);
            window.addEventListener('mouseleave', onPointerUp);
            canvas.addEventListener('click', onCanvasClick);
            canvas.addEventListener('touchstart', onPointerDown, { passive: true });
            window.addEventListener('touchmove', onPointerMove, { passive: false });
            window.addEventListener('touchend', onPointerUp);

            // --- Resize & Font Observers (No Scroll/Interval Hacks) ---
            if (typeof ResizeObserver !== 'undefined') {
                const resizeObserver = new ResizeObserver(() => updateAnchorAndBounds());
                resizeObserver.observe(container);
                resizeObserver.observe(aboutMeSpan);
                if (aboutUnderline) resizeObserver.observe(aboutUnderline);
                if (emptyCol) resizeObserver.observe(emptyCol);
            }
            window.addEventListener('resize', updateAnchorAndBounds);
            window.addEventListener('orientationchange', () => setTimeout(updateAnchorAndBounds, 250));
            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(updateAnchorAndBounds);
            }

            // --- Visibility & Clock Management ---
            const clock = new THREE.Clock();
            let isVisible = false;
            let accumulator = 0;

            const observer = new IntersectionObserver(
                (entries) => {
                    const nowVisible = entries[0].isIntersecting;
                    if (nowVisible && !isVisible) {
                        clock.getDelta();
                        accumulator = 0;
                        updateAnchorAndBounds();

                        if (!hasDoneEntranceSwing && !prefersReducedMotion) {
                            hasDoneEntranceSwing = true;
                            ropePoints[CONFIG.ROPE_SEGMENTS].x = Math.min(boundMaxX, anchorPos.x + 0.45);
                            ropePoints[CONFIG.ROPE_SEGMENTS].z = 0.25;
                        }
                    }
                    isVisible = nowVisible;
                },
                { threshold: 0.05 }
            );
            observer.observe(container);

            document.addEventListener('visibilitychange', () => {
                if (!document.hidden) {
                    clock.getDelta();
                    accumulator = 0;
                }
            });

            // --- Physics Step ---
            const stepPhysics = () => {
                const dtSq = CONFIG.FIXED_DT * CONFIG.FIXED_DT;

                if (isDragging) {
                    scratchTarget.copy(mouseTarget).sub(dragOffset);
                    clampTargetToBounds(scratchTarget);
                    const lastPt = ropePoints[CONFIG.ROPE_SEGMENTS];
                    scratchOffset.subVectors(scratchTarget, lastPt).multiplyScalar(CONFIG.DRAG_STIFFNESS);
                    lastPt.add(scratchOffset);
                    ropeOldPoints[CONFIG.ROPE_SEGMENTS].copy(lastPt);
                }

                for (let i = 1; i <= CONFIG.ROPE_SEGMENTS; i++) {
                    const current = ropePoints[i];
                    const old = ropeOldPoints[i];

                    scratchVel.subVectors(current, old).multiplyScalar(CONFIG.DAMPING_LINEAR);
                    if (scratchVel.length() > CONFIG.MAX_VELOCITY) {
                        scratchVel.setLength(CONFIG.MAX_VELOCITY);
                    }

                    old.copy(current);
                    current.add(scratchVel);
                    current.y += CONFIG.GRAVITY * dtSq;
                    current.x = Math.max(boundMinX, Math.min(boundMaxX, current.x));
                }

                ropePoints[0].copy(anchorPos);

                for (let k = 0; k < CONFIG.CONSTRAINT_ITERATIONS; k++) {
                    for (let i = 0; i < CONFIG.ROPE_SEGMENTS; i++) {
                        const p1 = ropePoints[i];
                        const p2 = ropePoints[i + 1];
                        scratchDelta.subVectors(p2, p1);
                        const dist = scratchDelta.length();
                        if (dist <= 0.00001) continue;

                        const diff = (dist - segmentLength) / dist;
                        scratchOffset.copy(scratchDelta).multiplyScalar(0.5 * diff);

                        if (i === 0) {
                            p2.addScaledVector(scratchOffset, -2);
                        } else {
                            p1.add(scratchOffset);
                            p2.sub(scratchOffset);
                        }
                    }
                    ropePoints[0].copy(anchorPos);
                }
            };

            const updateRibbonMesh = () => {
                const posArray = ribbonGeo.attributes.position.array;
                const camPos = camera.position;

                for (let i = 0; i <= CONFIG.ROPE_SEGMENTS; i++) {
                    const point = ropePoints[i];

                    if (i === 0) {
                        scratchTangent.subVectors(ropePoints[1], ropePoints[0]);
                    } else if (i === CONFIG.ROPE_SEGMENTS) {
                        scratchTangent.subVectors(ropePoints[i], ropePoints[i - 1]);
                    } else {
                        scratchTangent.subVectors(ropePoints[i + 1], ropePoints[i - 1]);
                    }

                    if (scratchTangent.lengthSq() < 0.0001) scratchTangent.set(0, -1, 0);
                    scratchTangent.normalize();

                    scratchToCam.subVectors(camPos, point).normalize();
                    scratchRight.crossVectors(scratchToCam, scratchTangent);
                    if (scratchRight.lengthSq() < 0.0001) scratchRight.set(1, 0, 0);
                    scratchRight.normalize().multiplyScalar(CONFIG.STRAP_HALF_WIDTH);

                    // Left vertex (u = 0) and right vertex (u = 1)
                    posArray[i * 6 + 0] = point.x - scratchRight.x;
                    posArray[i * 6 + 1] = point.y - scratchRight.y;
                    posArray[i * 6 + 2] = point.z - scratchRight.z;

                    posArray[i * 6 + 3] = point.x + scratchRight.x;
                    posArray[i * 6 + 4] = point.y + scratchRight.y;
                    posArray[i * 6 + 5] = point.z + scratchRight.z;
                }

                ribbonGeo.attributes.position.needsUpdate = true;
                ribbonGeo.computeVertexNormals();
            };

            const animate = () => {
                requestAnimationFrame(animate);
                if (!isVisible || !isReady || document.hidden) return;

                if (!prefersReducedMotion) {
                    accumulator += Math.min(clock.getDelta(), 0.05);
                    while (accumulator >= CONFIG.FIXED_DT) {
                        stepPhysics();
                        accumulator -= CONFIG.FIXED_DT;
                    }

                    updateRibbonMesh();

                    const lastPoint = ropePoints[CONFIG.ROPE_SEGMENTS];
                    const prevPoint = ropePoints[CONFIG.ROPE_SEGMENTS - 1];

                    pivotGroup.position.copy(lastPoint);
                    pin.position.copy(anchorPos);

                    scratchDir.subVectors(lastPoint, prevPoint).normalize();
                    const maxSin = Math.sin(CONFIG.MAX_SWING_ANGLE);
                    if (Math.abs(scratchDir.x) > maxSin) {
                        scratchDir.x = Math.sign(scratchDir.x) * maxSin;
                        scratchDir.normalize();
                    }

                    scratchQuat.setFromUnitVectors(DOWN_AXIS, scratchDir);
                    pivotGroup.quaternion.slerp(scratchQuat, 0.5);

                    if (!isDragging) {
                        pivotGroup.rotation.z *= CONFIG.DAMPING_ANGULAR;
                    }
                } else {
                    resetRopeToAnchor();
                    updateRibbonMesh();
                }

                renderer.render(scene, camera);
            };

            animate();
        } catch (err) {
            console.error('[lanyard.js] Initialization failed:', err);
            showLanyardFallback();
        }
    };

    window.addEventListener('load', () => {
        setTimeout(initLanyard, 80);
    });
})();
