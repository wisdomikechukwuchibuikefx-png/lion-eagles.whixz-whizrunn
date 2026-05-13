        const gameContainer = document.getElementById('game-container');
        const canvas = document.getElementById('game-canvas');
        const ctx = canvas.getContext('2d');
        const settingsToggle = document.getElementById('settings-toggle');
        const settingsPanel = document.getElementById('settings-panel');
        const modeOptions = document.querySelectorAll('.mode-option');
        const buyBtns = document.querySelectorAll('.buy-btn');
        const totalCoinsEl = document.getElementById('total-coins');

        let lanes = [];
        let player = {
            x: 0,
            y: 0,
            width: 18,
            height: 30,
            lane: 1,
            jumping: false,
            sliding: false,
            jumpHeight: 0,
            velocityY: 0,
            gravity: 0.6,
            jumpPower: -12,
            slideTime: 0,
            runFrame: 0,
            color: '#ff6b00',
            character: 'default', // default, lady, giant, superman
            purchased: { 'default': true, 'lady': false, 'giant': false, 'superman': false }
        };

        let obstacles = [];
        let coins = [];
        let score = 0;
        let currentCoins = 0;
        let totalCoins = parseInt(localStorage.getItem('totalCoins'), 10) || 0;
        let speed = 5;
        let gameRunning = true;
        let highScore = parseInt(localStorage.getItem('templeRunHighScore'), 10) || 0;

        // Load purchased characters from localStorage
        const purchaseData = JSON.parse(localStorage.getItem('purchasedCharacters')) || {};
        player.purchased = {
            'default': true,
            'lady': purchaseData['lady'] || false,
            'giant': purchaseData['giant'] || false,
            'superman': purchaseData['superman'] || false
        };

        let touchStartX = 0;
        let touchStartY = 0;

        function resizeCanvas() {
            canvas.width = gameContainer.clientWidth;
            canvas.height = gameContainer.clientHeight;
            updateLanes();
            player.x = lanes[player.lane];
            if (!player.y) player.y = canvas.height - 120;
        }

        function updateLanes() {
            const center = canvas.width / 2;
            lanes = [center - 96, center, center + 96];
        }

        function setGameBackground(page, game) {
            document.body.style.background = page;
            gameContainer.style.background = game;
        }

        function handleKeyDown(e) {
            if (!gameRunning) return;
            switch (e.key) {
                case 'ArrowLeft': changeLane(-1); break;
                case 'ArrowRight': changeLane(1); break;
                case 'ArrowUp': jump(); break;
                case 'ArrowDown': slide(); break;
            }
        }

        function handleTouchStart(e) {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }

        function handleTouchEnd(e) {
            if (!gameRunning) return;
            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;
            const deltaX = touchEndX - touchStartX;
            const deltaY = touchEndY - touchStartY;

            if (Math.abs(deltaX) > Math.abs(deltaY)) {
                if (deltaX > 50) changeLane(1);
                else if (deltaX < -50) changeLane(-1);
            } else {
                if (deltaY < -50) jump();
                else if (deltaY > 50) slide();
            }
        }

        function changeLane(direction) {
            player.lane = Math.max(0, Math.min(2, player.lane + direction));
            player.x = lanes[player.lane];
        }

        function jump() {
            if (!player.jumping && !player.sliding) {
                player.jumping = true;
                player.velocityY = player.jumpPower;
                player.y = canvas.height - 120; // reset base y
            }
        }

        function slide() {
            if (!player.jumping && !player.sliding) {
                player.sliding = true;
                player.slideTime = 0;
            }
        }

        function generateObstacle() {
            const types = ['car', 'gap'];
            if (Math.random() < 0.4) types.push('bike'); // 40% chance for bike
            const type = types[Math.floor(Math.random() * types.length)];
            const lane = Math.floor(Math.random() * 3);
            const carColors = ['#ffffff', '#1e90ff', '#ff3b30'];
            const obstacle = {
                x: lanes[lane],
                y: -70,
                width: type === 'gap' ? 88 : type === 'bike' ? 32 : 64,
                height: type === 'gap' ? 22 : type === 'bike' ? 48 : 38,
                type,
                lane,
                color: type === 'car' ? carColors[Math.floor(Math.random() * carColors.length)] : type === 'bike' ? '#333' : '#0b4b8a'
            };

            if (type === 'gap') obstacle.y = canvas.height - 22;
            obstacles.push(obstacle);
        }

        function generateCoin() {
            const lane = Math.floor(Math.random() * 3);
            coins.push({
                x: lanes[lane],
                y: -20,
                width: 20,
                height: 20,
                collected: false
            });
        }

        function update() {
            if (!gameRunning) return;
            player.runFrame += 0.2;

            if (player.jumping) {
                player.velocityY += player.gravity;
                player.y += player.velocityY;
                if (player.y >= canvas.height - 120) {
                    player.y = canvas.height - 120;
                    player.velocityY = 0;
                    player.jumping = false;
                }
            }

            if (player.sliding) {
                player.slideTime += 1;
                if (player.slideTime >= 36) player.sliding = false;
            }

            const speedModifier = player.jumping ? 0.8 : 1;

            obstacles.forEach(obstacle => obstacle.y += speed * speedModifier);
            coins.forEach(coin => coin.y += speed * speedModifier);
            obstacles = obstacles.filter(obstacle => obstacle.y < canvas.height + 100);
            coins = coins.filter(coin => coin.y < canvas.height + 50 && !coin.collected);

            if (Math.random() < 0.018) generateObstacle();
            if (Math.random() < 0.012) generateCoin();

            obstacles.forEach(obstacle => {
                if (checkCollision(player, obstacle)) {
                    gameOver();
                }
            });
            coins.forEach(coin => {
                if (!coin.collected && checkCollision(player, coin)) {
                    coin.collected = true;
                    currentCoins += 2;
                    totalCoins += 2;
                    localStorage.setItem('totalCoins', totalCoins);
                    updateCoins();
                }
            });

            speed += 0.0012;
            score += 1;
            updateScore();
        }

        function checkCollision(rect1, rect2) {
            const px = rect1.x - rect1.width / 2;
            const py = rect1.y + (player.sliding ? 17 : 0);
            const ph = player.sliding ? 17 : 29;
            return px < rect2.x + rect2.width &&
                   px + rect1.width > rect2.x &&
                   py < rect2.y + rect2.height &&
                   py + ph > rect2.y;
        }

        function updateScore() {
            document.getElementById('score').textContent = 'Score: ' + Math.floor(score);
        }

        function updateCoins() {
            document.getElementById('current-coins').textContent = 'Coins: ' + currentCoins;
            totalCoinsEl.textContent = 'Total Coins: ' + totalCoins;
        }

        function buyCharacter(char, price) {
            // If already purchased, just select it
            if (player.purchased[char]) {
                player.character = char;
                localStorage.setItem('currentCharacter', char);
                alert(`Selected ${char} character!`);
                return;
            }

            // Purchase new character
            if (totalCoins >= price) {
                totalCoins -= price;
                player.purchased[char] = true;
                player.character = char;
                localStorage.setItem('totalCoins', totalCoins);
                localStorage.setItem('currentCharacter', char);
                
                // Save purchase data
                localStorage.setItem('purchasedCharacters', JSON.stringify(player.purchased));
                
                updateCoins();
                updateCharacterButtons();
                alert(`🎉 Purchased ${char} character!`);
            } else {
                alert(`❌ Not enough coins! Need ${price - totalCoins} more coins.`);
            }
        }

        function updateCharacterButtons() {
            buyBtns.forEach(btn => {
                const char = btn.dataset.char;
                if (player.purchased[char]) {
                    btn.textContent = player.character === char ? '✓ SELECTED' : 'SELECT';
                    btn.style.background = player.character === char ? '#ffd700' : '#2196F3';
                    btn.style.color = player.character === char ? '#1c1c1c' : '#fff';
                } else {
                    btn.textContent = 'BUY';
                    btn.style.background = '#4CAF50';
                    btn.style.color = '#fff';
                }
            });
        }

        function gameOver() {
            gameRunning = false;
            if (score > highScore) {
                highScore = Math.floor(score);
                localStorage.setItem('templeRunHighScore', highScore);
            }
            document.getElementById('final-score').textContent = 'Score: ' + Math.floor(score);
            document.getElementById('high-score').textContent = 'High Score: ' + highScore;
            document.getElementById('game-over').style.display = 'block';
        }

        function restartGame() {
            player.lane = 1;
            player.x = lanes[player.lane];
            player.y = canvas.height - 120;
            player.jumping = false;
            player.sliding = false;
            player.jumpHeight = 0;
            player.velocityY = 0;
            player.slideTime = 0;
            obstacles = [];
            coins = [];
            score = 0;
            currentCoins = 0;
            speed = 5;
            gameRunning = true;
            document.getElementById('game-over').style.display = 'none';
            updateScore();
            updateCoins();
        }

        function drawGround() {
            ctx.save();
            ctx.fillStyle = '#7a562d';
            ctx.fillRect(0, canvas.height - 18, canvas.width, 18);
            ctx.fillStyle = 'rgba(255,255,255,0.08)';
            for (let i = 0; i < 16; i++) {
                ctx.fillRect(i * 40 + 14, canvas.height - 12, 22, 3);
            }
            ctx.restore();
        }

        function drawRunner() {
            const character = player.character || 'default';
            
            // Delegate to character-specific renderer
            if (character === 'lady') {
                drawLadyRunner();
            } else if (character === 'giant') {
                drawGiantRunner();
            } else if (character === 'superman') {
                drawSupermanRunner();
            } else {
                drawDefaultRunner();
            }
        }

        // MODERN 3D DEFAULT RUNNER - High-quality polished design
        function drawDefaultRunner() {
            const cx = player.x;
            const cy = player.y;
            
            // Smooth running animation cycle (0-1 normalized)
            const runCycle = (player.runFrame % 20) / 20;
            const legSwing = Math.sin(runCycle * Math.PI * 2) * 12;
            const armSwing = Math.sin(runCycle * Math.PI * 2) * 14;
            const hipBob = Math.cos(runCycle * Math.PI * 2) * 2;
            const bodyTilt = Math.sin(runCycle * Math.PI * 2) * 1.5;

            ctx.save();
            ctx.translate(cx, cy + hipBob);
            ctx.scale(0.5, 0.5);

            // Enhanced shadow for depth
            ctx.fillStyle = 'rgba(0,0,0,0.25)';
            ctx.beginPath();
            ctx.ellipse(0, player.height + 14, 26, 10, 0, 0, Math.PI * 2);
            ctx.fill();

            // Color palette - modern vibrant
            const shirtColor = '#2563eb';      // Modern electric blue
            const accentColor = '#3b82f6';     // Lighter accent
            const shortColor = '#1e40af';      // Dark navy
            const shoeColor = '#dc2626';       // Vibrant red
            const skinColor = '#fdbf69';       // Warm tan
            const hairColor = '#6b4423';       // Natural brown

            ctx.translate(0, -bodyTilt * 0.5);

            // --- LOWER BODY ---
            // Shorts with modern shape
            ctx.fillStyle = shortColor;
            ctx.beginPath();
            ctx.moveTo(-14, -2);
            ctx.lineTo(14, -2);
            ctx.quadraticCurveTo(16, 0, 15, 20);
            ctx.lineTo(-15, 20);
            ctx.quadraticCurveTo(-16, 0, -14, -2);
            ctx.closePath();
            ctx.fill();

            // Shorts highlight
            ctx.fillStyle = 'rgba(255,255,255,0.15)';
            ctx.fillRect(-12, 0, 24, 8);

            // LEFT LEG - Smooth animation
            const leftLegY = 20 + legSwing;
            ctx.fillStyle = skinColor;
            ctx.beginPath();
            ctx.moveTo(-8, 20);
            ctx.lineTo(-8, leftLegY + 24);
            ctx.lineTo(-3, leftLegY + 24);
            ctx.lineTo(-3, 20);
            ctx.closePath();
            ctx.fill();

            // LEFT SHOE
            ctx.fillStyle = shoeColor;
            ctx.beginPath();
            ctx.moveTo(-10, leftLegY + 24);
            ctx.lineTo(0, leftLegY + 24);
            ctx.lineTo(1, leftLegY + 32);
            ctx.lineTo(-11, leftLegY + 32);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#991b1b';
            ctx.fillRect(-10, leftLegY + 29, 11, 2);

            // RIGHT LEG - Opposite phase
            const rightLegY = 20 - legSwing;
            ctx.fillStyle = skinColor;
            ctx.beginPath();
            ctx.moveTo(3, 20);
            ctx.lineTo(3, rightLegY + 24);
            ctx.lineTo(8, rightLegY + 24);
            ctx.lineTo(8, 20);
            ctx.closePath();
            ctx.fill();

            // RIGHT SHOE
            ctx.fillStyle = shoeColor;
            ctx.beginPath();
            ctx.moveTo(0, rightLegY + 24);
            ctx.lineTo(10, rightLegY + 24);
            ctx.lineTo(11, rightLegY + 32);
            ctx.lineTo(1, rightLegY + 32);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#991b1b';
            ctx.fillRect(0, rightLegY + 29, 11, 2);

            // --- UPPER BODY ---
            // Torso with modern proportions
            ctx.fillStyle = shirtColor;
            ctx.beginPath();
            ctx.moveTo(-13, -28);
            ctx.lineTo(13, -28);
            ctx.quadraticCurveTo(15, -26, 15, -20);
            ctx.lineTo(15, 0);
            ctx.quadraticCurveTo(14, 4, 12, 4);
            ctx.lineTo(-12, 4);
            ctx.quadraticCurveTo(-14, 4, -15, 0);
            ctx.lineTo(-15, -20);
            ctx.quadraticCurveTo(-15, -26, -13, -28);
            ctx.closePath();
            ctx.fill();

            // Shirt accent stripe
            ctx.fillStyle = accentColor;
            ctx.fillRect(-2, -28, 4, 32);

            // Torso shine for 3D effect
            ctx.fillStyle = 'rgba(255,255,255,0.2)';
            ctx.beginPath();
            ctx.ellipse(-4, -15, 6, 10, -0.3, 0, Math.PI * 2);
            ctx.fill();

            // --- LEFT ARM ---
            const leftArmRotation = armSwing * 0.7;
            ctx.save();
            ctx.translate(-15, -18);
            ctx.rotate((leftArmRotation * Math.PI) / 180);
            
            ctx.fillStyle = shirtColor;
            ctx.fillRect(0, 0, 8, 28);
            ctx.fillStyle = skinColor;
            ctx.fillRect(0, 28, 8, 10);
            
            ctx.restore();

            // --- RIGHT ARM ---
            const rightArmRotation = -armSwing * 0.7;
            ctx.save();
            ctx.translate(15, -18);
            ctx.rotate((rightArmRotation * Math.PI) / 180);
            
            ctx.fillStyle = shirtColor;
            ctx.fillRect(-8, 0, 8, 28);
            ctx.fillStyle = skinColor;
            ctx.fillRect(-8, 28, 8, 10);
            
            ctx.restore();

            // --- HEAD ---
            ctx.fillStyle = skinColor;
            ctx.beginPath();
            ctx.arc(0, -42, 14, 0, Math.PI * 2);
            ctx.fill();

            // Head shine
            ctx.fillStyle = 'rgba(255,255,255,0.25)';
            ctx.beginPath();
            ctx.arc(-4, -46, 5, 0, Math.PI * 2);
            ctx.fill();

            // --- HAIR (Modern Spiky Style) ---
            ctx.fillStyle = hairColor;
            ctx.beginPath();
            ctx.moveTo(-14, -48);
            ctx.lineTo(-10, -58);
            ctx.lineTo(-4, -60);
            ctx.lineTo(0, -62);
            ctx.lineTo(4, -60);
            ctx.lineTo(10, -58);
            ctx.lineTo(14, -48);
            ctx.quadraticCurveTo(14, -42, 12, -40);
            ctx.lineTo(-12, -40);
            ctx.quadraticCurveTo(-14, -42, -14, -48);
            ctx.closePath();
            ctx.fill();

            // Eyes
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(-5, -44, 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(5, -44, 2, 0, Math.PI * 2);
            ctx.fill();

            // Smile
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(0, -40, 4, 0, Math.PI);
            ctx.stroke();

            ctx.restore();
        }

        // LADY RUNNER - Elegant flowing design
        function drawLadyRunner() {
            const cx = player.x;
            const cy = player.y;
            
            const runCycle = (player.runFrame % 20) / 20;
            const legSwing = Math.sin(runCycle * Math.PI * 2) * 14;
            const armSwing = Math.sin(runCycle * Math.PI * 2) * 16;
            const hipBob = Math.cos(runCycle * Math.PI * 2) * 2.5;

            ctx.save();
            ctx.translate(cx, cy + hipBob);
            ctx.scale(0.5, 0.5);

            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.25)';
            ctx.beginPath();
            ctx.ellipse(0, player.height + 14, 26, 10, 0, 0, Math.PI * 2);
            ctx.fill();

            const topColor = '#ff69b4';        // Hot pink
            const bottomColor = '#fff';        // White
            const shoeColor = '#1a1a1a';       // Black
            const skinColor = '#fec5bb';       // Light skin tone
            const hairColor = '#8b4513';       // Brown

            // Skirt - flowing design
            ctx.fillStyle = topColor;
            ctx.beginPath();
            ctx.moveTo(-14, 0);
            ctx.lineTo(14, 0);
            ctx.quadraticCurveTo(18, 6, 16, 24);
            ctx.lineTo(-16, 24);
            ctx.quadraticCurveTo(-18, 6, -14, 0);
            ctx.closePath();
            ctx.fill();

            // Skirt shine
            ctx.fillStyle = 'rgba(255,255,255,0.2)';
            ctx.fillRect(-8, 4, 16, 6);

            // LEFT LEG
            const leftLegY = 24 + legSwing;
            ctx.fillStyle = skinColor;
            ctx.beginPath();
            ctx.moveTo(-6, 24);
            ctx.lineTo(-6, leftLegY + 20);
            ctx.lineTo(-1, leftLegY + 20);
            ctx.lineTo(-1, 24);
            ctx.closePath();
            ctx.fill();

            // LEFT SHOE
            ctx.fillStyle = shoeColor;
            ctx.beginPath();
            ctx.arc(-3.5, leftLegY + 28, 5, 0, Math.PI * 2);
            ctx.fill();

            // RIGHT LEG
            const rightLegY = 24 - legSwing;
            ctx.fillStyle = skinColor;
            ctx.beginPath();
            ctx.moveTo(1, 24);
            ctx.lineTo(1, rightLegY + 20);
            ctx.lineTo(6, rightLegY + 20);
            ctx.lineTo(6, 24);
            ctx.closePath();
            ctx.fill();

            // RIGHT SHOE
            ctx.fillStyle = shoeColor;
            ctx.beginPath();
            ctx.arc(3.5, rightLegY + 28, 5, 0, Math.PI * 2);
            ctx.fill();

            // Top/Shirt
            ctx.fillStyle = topColor;
            ctx.beginPath();
            ctx.moveTo(-12, -26);
            ctx.lineTo(12, -26);
            ctx.lineTo(14, -2);
            ctx.lineTo(-14, -2);
            ctx.closePath();
            ctx.fill();

            // LEFT ARM - Elegant curve
            const leftArmRotation = armSwing * 0.6;
            ctx.save();
            ctx.translate(-14, -16);
            ctx.rotate((leftArmRotation * Math.PI) / 180);
            ctx.fillStyle = topColor;
            ctx.fillRect(0, 0, 6, 30);
            ctx.fillStyle = skinColor;
            ctx.fillRect(0, 30, 6, 8);
            ctx.restore();

            // RIGHT ARM
            const rightArmRotation = -armSwing * 0.6;
            ctx.save();
            ctx.translate(14, -16);
            ctx.rotate((rightArmRotation * Math.PI) / 180);
            ctx.fillStyle = topColor;
            ctx.fillRect(-6, 0, 6, 30);
            ctx.fillStyle = skinColor;
            ctx.fillRect(-6, 30, 6, 8);
            ctx.restore();

            // HEAD
            ctx.fillStyle = skinColor;
            ctx.beginPath();
            ctx.arc(0, -40, 13, 0, Math.PI * 2);
            ctx.fill();

            // HAIR - Long flowing
            ctx.fillStyle = hairColor;
            ctx.beginPath();
            ctx.moveTo(-13, -42);
            ctx.quadraticCurveTo(-18, -35, -16, -20);
            ctx.lineTo(16, -20);
            ctx.quadraticCurveTo(18, -35, 13, -42);
            ctx.lineTo(10, -52);
            ctx.lineTo(0, -55);
            ctx.lineTo(-10, -52);
            ctx.closePath();
            ctx.fill();

            // Hair wave
            ctx.fillStyle = 'rgba(139, 69, 19, 0.6)';
            ctx.beginPath();
            ctx.moveTo(-16, -22);
            ctx.quadraticCurveTo(-20, -15, -15, -5);
            ctx.lineTo(-12, -8);
            ctx.quadraticCurveTo(-18, -16, -14, -24);
            ctx.closePath();
            ctx.fill();

            // Eyes
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(-5, -42, 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(5, -42, 2, 0, Math.PI * 2);
            ctx.fill();

            // Lips
            ctx.fillStyle = '#ff4466';
            ctx.beginPath();
            ctx.arc(0, -36, 3, 0, Math.PI);
            ctx.fill();

            ctx.restore();
        }

        // GIANT RUNNER - Muscular powerful design
        function drawGiantRunner() {
            const cx = player.x;
            const cy = player.y;
            
            const runCycle = (player.runFrame % 20) / 20;
            const legSwing = Math.sin(runCycle * Math.PI * 2) * 10;
            const armSwing = Math.sin(runCycle * Math.PI * 2) * 12;
            const hipBob = Math.cos(runCycle * Math.PI * 2) * 1.5;

            ctx.save();
            ctx.translate(cx, cy + hipBob);
            ctx.scale(0.5, 0.5);

            // Larger shadow for bigger character
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            ctx.beginPath();
            ctx.ellipse(0, player.height + 16, 32, 12, 0, 0, Math.PI * 2);
            ctx.fill();

            const skinColor = '#22aa44';       // Green skin
            const shortColor = '#553300';      // Brown
            const shoeColor = '#000';          // Black
            const muscleColor = '#1a7722';     // Darker green

            // Much larger proportions
            const scale = 1.4;

            // Shorts
            ctx.fillStyle = shortColor;
            ctx.beginPath();
            ctx.moveTo(-16, -2);
            ctx.lineTo(16, -2);
            ctx.lineTo(16, 22);
            ctx.lineTo(-16, 22);
            ctx.closePath();
            ctx.fill();

            // LEFT HUGE LEG
            const leftLegY = 22 + legSwing * 0.8;
            ctx.fillStyle = skinColor;
            ctx.beginPath();
            ctx.moveTo(-10, 22);
            ctx.lineTo(-10, leftLegY + 32);
            ctx.lineTo(-2, leftLegY + 32);
            ctx.lineTo(-2, 22);
            ctx.closePath();
            ctx.fill();

            // Muscle definition
            ctx.fillStyle = muscleColor;
            ctx.fillRect(-10, 28, 8, 3);
            ctx.fillRect(-10, 38, 8, 3);

            // LEFT SHOE
            ctx.fillStyle = shoeColor;
            ctx.fillRect(-11, leftLegY + 32, 12, 10);

            // RIGHT HUGE LEG
            const rightLegY = 22 - legSwing * 0.8;
            ctx.fillStyle = skinColor;
            ctx.beginPath();
            ctx.moveTo(2, 22);
            ctx.lineTo(2, rightLegY + 32);
            ctx.lineTo(10, rightLegY + 32);
            ctx.lineTo(10, 22);
            ctx.closePath();
            ctx.fill();

            // Muscle definition
            ctx.fillStyle = muscleColor;
            ctx.fillRect(2, 28, 8, 3);
            ctx.fillRect(2, 38, 8, 3);

            // RIGHT SHOE
            ctx.fillStyle = shoeColor;
            ctx.fillRect(0, rightLegY + 32, 12, 10);

            // Massive torso
            ctx.fillStyle = skinColor;
            ctx.beginPath();
            ctx.moveTo(-16, -32);
            ctx.lineTo(16, -32);
            ctx.lineTo(18, -2);
            ctx.lineTo(-18, -2);
            ctx.closePath();
            ctx.fill();

            // Chest muscle
            ctx.fillStyle = muscleColor;
            ctx.beginPath();
            ctx.arc(-6, -14, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(6, -14, 8, 0, Math.PI * 2);
            ctx.fill();

            // Abs
            ctx.fillStyle = 'rgba(0,0,0,0.15)';
            ctx.fillRect(-2, -5, 4, 3);
            ctx.fillRect(-2, 2, 4, 3);

            // MASSIVE ARMS
            const leftArmRotation = armSwing * 0.5;
            ctx.save();
            ctx.translate(-18, -20);
            ctx.rotate((leftArmRotation * Math.PI) / 180);
            ctx.fillStyle = skinColor;
            ctx.fillRect(0, 0, 12, 32);
            ctx.fillStyle = muscleColor;
            ctx.beginPath();
            ctx.arc(6, 8, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // RIGHT MASSIVE ARM
            const rightArmRotation = -armSwing * 0.5;
            ctx.save();
            ctx.translate(18, -20);
            ctx.rotate((rightArmRotation * Math.PI) / 180);
            ctx.fillStyle = skinColor;
            ctx.fillRect(-12, 0, 12, 32);
            ctx.fillStyle = muscleColor;
            ctx.beginPath();
            ctx.arc(-6, 8, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Giant head
            ctx.fillStyle = skinColor;
            ctx.beginPath();
            ctx.arc(0, -44, 16, 0, Math.PI * 2);
            ctx.fill();

            // Angry eyes
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(-6, -46, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(6, -46, 3, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(-6, -45, 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(6, -45, 2, 0, Math.PI * 2);
            ctx.fill();

            // Frown
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, -40, 5, Math.PI, 0);
            ctx.stroke();

            ctx.restore();
        }

        // SUPERMAN RUNNER - Superhero design
        function drawSupermanRunner() {
            const cx = player.x;
            const cy = player.y;
            
            const runCycle = (player.runFrame % 20) / 20;
            const legSwing = Math.sin(runCycle * Math.PI * 2) * 13;
            const armSwing = Math.sin(runCycle * Math.PI * 2) * 15;
            const hipBob = Math.cos(runCycle * Math.PI * 2) * 2;
            const caperFly = Math.sin(runCycle * Math.PI * 2 + 0.5) * 3;

            ctx.save();
            ctx.translate(cx, cy + hipBob);
            ctx.scale(0.5, 0.5);

            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.25)';
            ctx.beginPath();
            ctx.ellipse(0, player.height + 14, 27, 10, 0, 0, Math.PI * 2);
            ctx.fill();

            const suitColor = '#0052cc';       // Superman blue
            const capeColor = '#cc0000';       // Red cape
            const skinColor = '#ffd4a3';       // Light tan
            const hairColor = '#000';          // Black

            // CAPE - flowing behind
            ctx.fillStyle = capeColor;
            ctx.globalAlpha = 0.85;
            ctx.beginPath();
            ctx.moveTo(-14, -22);
            ctx.lineTo(-20, -10 + caperFly);
            ctx.lineTo(-18, 30 + caperFly * 2);
            ctx.lineTo(0, 35);
            ctx.lineTo(18, 30 + caperFly * 2);
            ctx.lineTo(20, -10 + caperFly);
            ctx.lineTo(14, -22);
            ctx.closePath();
            ctx.fill();
            ctx.globalAlpha = 1;

            // Suit shorts
            ctx.fillStyle = suitColor;
            ctx.beginPath();
            ctx.moveTo(-14, 0);
            ctx.lineTo(14, 0);
            ctx.quadraticCurveTo(16, 4, 15, 22);
            ctx.lineTo(-15, 22);
            ctx.quadraticCurveTo(-16, 4, -14, 0);
            ctx.closePath();
            ctx.fill();

            // Yellow belt
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(-16, 18, 32, 6);

            // LEFT LEG
            const leftLegY = 22 + legSwing;
            ctx.fillStyle = skinColor;
            ctx.beginPath();
            ctx.moveTo(-7, 22);
            ctx.lineTo(-7, leftLegY + 22);
            ctx.lineTo(-2, leftLegY + 22);
            ctx.lineTo(-2, 22);
            ctx.closePath();
            ctx.fill();

            // LEFT BOOT
            ctx.fillStyle = '#000';
            ctx.fillRect(-8, leftLegY + 22, 8, 10);

            // RIGHT LEG
            const rightLegY = 22 - legSwing;
            ctx.fillStyle = skinColor;
            ctx.beginPath();
            ctx.moveTo(2, 22);
            ctx.lineTo(2, rightLegY + 22);
            ctx.lineTo(7, rightLegY + 22);
            ctx.lineTo(7, 22);
            ctx.closePath();
            ctx.fill();

            // RIGHT BOOT
            ctx.fillStyle = '#000';
            ctx.fillRect(0, rightLegY + 22, 8, 10);

            // Suit torso
            ctx.fillStyle = suitColor;
            ctx.beginPath();
            ctx.moveTo(-13, -26);
            ctx.lineTo(13, -26);
            ctx.lineTo(15, 0);
            ctx.lineTo(-15, 0);
            ctx.closePath();
            ctx.fill();

            // Superman S logo
            ctx.fillStyle = '#ffd700';
            ctx.font = 'bold 18px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('S', 0, -10);

            // LEFT ARM
            const leftArmRotation = armSwing * 0.7;
            ctx.save();
            ctx.translate(-15, -16);
            ctx.rotate((leftArmRotation * Math.PI) / 180);
            ctx.fillStyle = suitColor;
            ctx.fillRect(0, 0, 8, 26);
            ctx.fillStyle = skinColor;
            ctx.fillRect(0, 26, 8, 10);
            ctx.restore();

            // RIGHT ARM
            const rightArmRotation = -armSwing * 0.7;
            ctx.save();
            ctx.translate(15, -16);
            ctx.rotate((rightArmRotation * Math.PI) / 180);
            ctx.fillStyle = suitColor;
            ctx.fillRect(-8, 0, 8, 26);
            ctx.fillStyle = skinColor;
            ctx.fillRect(-8, 26, 8, 10);
            ctx.restore();

            // Head
            ctx.fillStyle = skinColor;
            ctx.beginPath();
            ctx.arc(0, -41, 13, 0, Math.PI * 2);
            ctx.fill();

            // Hair - Classic Superman
            ctx.fillStyle = hairColor;
            ctx.beginPath();
            ctx.moveTo(-13, -46);
            ctx.lineTo(-8, -56);
            ctx.lineTo(0, -58);
            ctx.lineTo(8, -56);
            ctx.lineTo(13, -46);
            ctx.lineTo(12, -38);
            ctx.lineTo(-12, -38);
            ctx.closePath();
            ctx.fill();

            // Eyes - heroic
            ctx.fillStyle = '#0052cc';
            ctx.beginPath();
            ctx.arc(-5, -43, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(5, -43, 2.5, 0, Math.PI * 2);
            ctx.fill();

            // Confident smile
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(0, -39, 4, 0, Math.PI);
            ctx.stroke();

            ctx.restore();
        }

        function drawObstacles() {
            const wheelRotation = (player.runFrame * 0.2) % (Math.PI * 2);
            obstacles.forEach(obstacle => {
                if (obstacle.type === 'gap') {
                    ctx.fillStyle = 'rgba(10,10,30,0.88)';
                    ctx.fillRect(obstacle.x - obstacle.width / 2, obstacle.y, obstacle.width, obstacle.height);
                } else if (obstacle.type === 'car') {
                    const cx = obstacle.x;
                    const cy = obstacle.y;
                    const w = obstacle.width;
                    const h = obstacle.height;
                    const color = obstacle.color;

                    ctx.save();
                    ctx.translate(cx, cy);

                    // Top view: main body as rounded rectangle
                    ctx.fillStyle = color;
                    ctx.beginPath();
                    ctx.roundRect(-w/2, -h/2, w, h, 4);
                    ctx.fill();

                    // Windows (center)
                    ctx.fillStyle = 'rgba(20,20,20,0.8)';
                    ctx.fillRect(-w/4, -h/4, w/2, h/2);

                    // Wheels at corners
                    ctx.fillStyle = '#111';
                    const wheelSize = 6;
                    ctx.fillRect(-w/2 + 2, -h/2 + 2, wheelSize, wheelSize); // front left
                    ctx.fillRect(w/2 - wheelSize - 2, -h/2 + 2, wheelSize, wheelSize); // front right
                    ctx.fillRect(-w/2 + 2, h/2 - wheelSize - 2, wheelSize, wheelSize); // rear left
                    ctx.fillRect(w/2 - wheelSize - 2, h/2 - wheelSize - 2, wheelSize, wheelSize); // rear right

                    ctx.restore();
                } else if (obstacle.type === 'bike') {
                    const cx = obstacle.x;
                    const cy = obstacle.y;
                    const w = obstacle.width;
                    const h = obstacle.height;
                    const color = obstacle.color;

                    ctx.save();
                    ctx.translate(cx, cy);

                    // Bike body
                    ctx.fillStyle = color;
                    ctx.fillRect(-w/2, -h/4, w, h/2);

                    // Wheels
                    ctx.fillStyle = '#111';
                    const wheelRadius = 8;
                    // Left wheel
                    ctx.save();
                    ctx.translate(-w/2 + wheelRadius, 0);
                    ctx.rotate(wheelRotation);
                    ctx.beginPath();
                    ctx.arc(0, 0, wheelRadius, 0, Math.PI * 2);
                    ctx.fill();
                    // Spokes
                    ctx.strokeStyle = '#555';
                    ctx.lineWidth = 2;
                    for (let i = 0; i < 4; i++) {
                        ctx.beginPath();
                        ctx.moveTo(0, 0);
                        ctx.lineTo(Math.cos(i * Math.PI / 2) * wheelRadius, Math.sin(i * Math.PI / 2) * wheelRadius);
                        ctx.stroke();
                    }
                    ctx.restore();
                    // Right wheel
                    ctx.save();
                    ctx.translate(w/2 - wheelRadius, 0);
                    ctx.rotate(wheelRotation);
                    ctx.beginPath();
                    ctx.arc(0, 0, wheelRadius, 0, Math.PI * 2);
                    ctx.fill();
                    // Spokes
                    ctx.strokeStyle = '#555';
                    ctx.lineWidth = 2;
                    for (let i = 0; i < 4; i++) {
                        ctx.beginPath();
                        ctx.moveTo(0, 0);
                        ctx.lineTo(Math.cos(i * Math.PI / 2) * wheelRadius, Math.sin(i * Math.PI / 2) * wheelRadius);
                        ctx.stroke();
                    }
                    ctx.restore();

                    // Rider silhouette
                    ctx.fillStyle = 'rgba(0,0,0,0.6)';
                    ctx.fillRect(-4, -h/4 - 6, 8, 12);

                    ctx.restore();
                } else if (obstacle.type === 'lorry') {
                    const cx = obstacle.x;
                    const cy = obstacle.y;
                    const w = obstacle.width;
                    const h = obstacle.height;

                    ctx.save();
                    ctx.translate(cx, cy);

                    // Top view: long body
                    ctx.fillStyle = '#4f92d1';
                    ctx.beginPath();
                    ctx.roundRect(-w/2, -h/2, w, h, 4);
                    ctx.fill();

                    // Cabin
                    ctx.fillStyle = '#1f3d7a';
                    ctx.fillRect(-w/2, -h/2, w/3, h);

                    // Wheels
                    ctx.fillStyle = '#111';
                    const wheelSize = 6;
                    for (let i = 0; i < 4; i++) {
                        ctx.fillRect(-w/2 + 10 + i*15, h/2 - wheelSize - 2, wheelSize, wheelSize);
                    }

                    ctx.restore();
                }
            });
        }

        function drawCoins() {
            coins.forEach(coin => {
                if (!coin.collected) {
                    ctx.save();
                    ctx.translate(coin.x, coin.y + coin.height / 2);
                    ctx.fillStyle = '#ffd700';
                    ctx.beginPath();
                    ctx.arc(0, 0, 10, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = 'rgba(255,255,255,0.6)';
                    ctx.fillRect(-3, -10, 6, 20);
                    ctx.restore();
                }
            });
        }

        function draw() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            drawGround();
            ctx.strokeStyle = 'rgba(255,255,255,0.16)';
            ctx.lineWidth = 2;
            for (let i = 0; i < lanes.length; i++) {
                ctx.beginPath();
                ctx.moveTo(lanes[i] - 54, 0);
                ctx.lineTo(lanes[i] - 54, canvas.height);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(lanes[i] + 54, 0);
                ctx.lineTo(lanes[i] + 54, canvas.height);
                ctx.stroke();
            }
            drawObstacles();
            drawCoins();
            drawRunner();
        }

        function gameLoop() {
            update();
            draw();
            requestAnimationFrame(gameLoop);
        }

        window.addEventListener('resize', resizeCanvas);
        document.addEventListener('keydown', handleKeyDown);
        canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
        canvas.addEventListener('touchend', handleTouchEnd, { passive: true });
        settingsToggle.addEventListener('click', () => settingsPanel.classList.toggle('open'));
        modeOptions.forEach(option => {
            option.addEventListener('click', () => setGameBackground(option.dataset.page, option.dataset.game));
        });
        buyBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const char = btn.dataset.char;
                const price = parseInt(btn.dataset.price, 10);
                buyCharacter(char, price);
            });
        });
        document.getElementById('restart-btn').addEventListener('click', restartGame);
        document.getElementById('jump-btn').addEventListener('click', jump);

        resizeCanvas();
        player.x = lanes[player.lane];
        player.y = canvas.height - 120;
        player.character = localStorage.getItem('currentCharacter') || 'default';
        setGameBackground('linear-gradient(to bottom, #87CEEB, #98FB98)', '#f8f9fb');
        updateCoins();
        updateCharacterButtons();
        gameLoop();