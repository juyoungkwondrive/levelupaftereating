document.addEventListener('DOMContentLoaded', () => {
    // 전역 변수
    let allRestaurants = [];
    let foodData = [];
    let coffeeData = [];
    let barData = [];
    let currentMode = 'light';
    let map;
    let tileLayer;
    let dataLoaded = false;

    // 본부(HQ) 위치
    const HQ_LAT = 37.5167791;
    const HQ_LNG = 127.0320472;
    const DEFAULT_ZOOM = 16;

    // 타일 URL
    const LIGHT_TILES = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
    const DARK_TILES = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

    // 음식 타입 (카페 제외)
    const FOOD_TYPES = ['한식', '양식', '중식', '일식', '아시안', '패스트푸드', '분식', '샐러드&샌드위치'];
    const BAR_TYPES = ['이자카야', '와인바', '칵테일바', '펍', '포차'];

    // 화면 요소
    const screens = document.querySelectorAll('.screen');
    const startBtn = document.getElementById('start-btn');
    const modeSwitch = document.getElementById('mode-switch');
    const startPotionBtn = document.getElementById('start-potion-btn');
    const backToSplashBtn = document.getElementById('back-to-splash-btn');
    const goToBestiaryBtn = document.getElementById('go-to-bestiary-btn');
    const goToRandomizerBtn = document.getElementById('go-to-randomizer-btn');
    const backToMapFromBestiaryBtn = document.getElementById('back-to-map-from-bestiary-btn');
    const backToMapFromRandomizerBtn = document.getElementById('back-to-map-from-randomizer-btn');
    const backToSplashFromPotionBtn = document.getElementById('back-to-splash-from-potion-btn');
    const drawBtn = document.getElementById('draw-btn');
    const bestiaryModal = document.getElementById('bestiary-modal');
    const modalCloseBtn = bestiaryModal ? bestiaryModal.querySelector('.close-btn') : null;
    const potionModal = document.getElementById('potion-modal');
    const potionModalCloseBtn = potionModal ? potionModal.querySelector('.close-btn') : null;

    // 화면 전환 함수
    function showScreen(screenId) {
        screens.forEach(screen => screen.classList.remove('active'));
        const nextScreen = document.getElementById(screenId);
        if (nextScreen) {
            nextScreen.classList.add('active');
            if (screenId === 'map-screen' && map) {
                setTimeout(() => map.invalidateSize(), 400);
            }
        }
    }

    // 모드 전환 함수
    function setMode(mode) {
        currentMode = mode;
        if (mode === 'dark') {
            document.body.classList.add('dark-mode');
            allRestaurants = barData;
            document.getElementById('map-title').textContent = '학동 야간 던전';
            document.getElementById('map-subtitle').textContent = '(야간 탐색 모드)';
            document.getElementById('bestiary-title').textContent = '📖 야간 몬스터 도감';
            document.getElementById('bestiary-subtitle').textContent = '(학동 야간 던전 출몰 리스트)';
            document.getElementById('randomizer-title').textContent = '🎲 오늘의 야간 보스 찾기!';
            document.getElementById('splash-title').textContent = '야간 출정! 학동 술집!';
            document.getElementById('splash-subtitle').textContent = '야간 퀘스트를 시작하라!';
            document.getElementById('splash-msg').textContent = '용사여, 술잔 무기 들고 야간 던전으로 떠나라!';
            startBtn.textContent = '야간 출정!';
            if (map && tileLayer) {
                tileLayer.setUrl(DARK_TILES);
            }
        } else {
            document.body.classList.remove('dark-mode');
            allRestaurants = foodData;
            document.getElementById('map-title').textContent = '학동 맛집';
            document.getElementById('map-subtitle').textContent = '(던전 탐색 준비 완료!)';
            document.getElementById('bestiary-title').textContent = '📖 몬스터 도감';
            document.getElementById('bestiary-subtitle').textContent = '(학동 던전 출몰 몬스터 리스트)';
            document.getElementById('randomizer-title').textContent = '🎲 오늘의 보스 몬스터 찾기!';
            document.getElementById('splash-title').textContent = '밥 먹고 레벨업! 학동 맛집!';
            document.getElementById('splash-subtitle').textContent = '점심 퀘스트를 시작하라!';
            document.getElementById('splash-msg').textContent = '용사여, 숟가락 무기 들고 던전으로 떠나 전리품을 획득하라!';
            startBtn.textContent = '출정 준비!';
            if (map && tileLayer) {
                tileLayer.setUrl(LIGHT_TILES);
            }
        }
        buildTypeButtons();
        if (map) {
            clearMapMarkers();
            displayMapMarkers(allRestaurants);
        }
    }

    // 토글 스위치 이벤트
    modeSwitch.addEventListener('change', () => {
        setMode(modeSwitch.checked ? 'dark' : 'light');
    });

    // 타입 버튼 동적 생성
    function buildTypeButtons() {
        const container = document.getElementById('type-btn-group');
        container.innerHTML = '';
        const types = currentMode === 'dark' ? BAR_TYPES : FOOD_TYPES;

        const allBtn = document.createElement('button');
        allBtn.className = 'type-btn';
        allBtn.dataset.type = 'all';
        allBtn.textContent = '전체';
        container.appendChild(allBtn);

        types.forEach(type => {
            const btn = document.createElement('button');
            btn.className = 'type-btn';
            btn.dataset.type = type;
            btn.textContent = type;
            container.appendChild(btn);
        });
    }

    // ==============================================
    // 1. 네비게이션 이벤트 리스너
    // ==============================================
    startBtn.addEventListener('click', () => {
        if (!dataLoaded) {
            alert('데이터 로딩 중... 잠시 후 다시 시도해주세요.');
            return;
        }
        initMap();
        clearMapMarkers();
        displayMapMarkers(allRestaurants);
        showScreen('map-screen');
    });

    startPotionBtn.addEventListener('click', () => {
        if (!dataLoaded) {
            alert('데이터 로딩 중... 잠시 후 다시 시도해주세요.');
            return;
        }
        showScreen('potion-shop-screen');
        displayPotionShop(coffeeData);
    });

    backToSplashBtn.addEventListener('click', () => showScreen('splash-screen'));

    goToBestiaryBtn.addEventListener('click', () => {
        showScreen('bestiary-screen');
        displayBestiaryList(allRestaurants);
    });

    goToRandomizerBtn.addEventListener('click', () => showScreen('randomizer-screen'));
    backToMapFromBestiaryBtn.addEventListener('click', () => showScreen('map-screen'));
    backToMapFromRandomizerBtn.addEventListener('click', () => showScreen('map-screen'));
    backToSplashFromPotionBtn.addEventListener('click', () => showScreen('splash-screen'));

    // 모달 닫기 이벤트
    if (modalCloseBtn) {
        modalCloseBtn.addEventListener('click', () => bestiaryModal.classList.remove('active'));
    }
    if (bestiaryModal) {
        bestiaryModal.addEventListener('click', (e) => {
            if (e.target === bestiaryModal) bestiaryModal.classList.remove('active');
        });
    }
    if (potionModalCloseBtn) {
        potionModalCloseBtn.addEventListener('click', () => potionModal.classList.remove('active'));
    }
    if (potionModal) {
        potionModal.addEventListener('click', (e) => {
            if (e.target === potionModal) potionModal.classList.remove('active');
        });
    }

    // ==============================================
    // 2. 지도 초기화
    // ==============================================
    function initMap() {
        if (map) return;
        map = L.map('map').setView([HQ_LAT, HQ_LNG], DEFAULT_ZOOM);
        const tileUrl = currentMode === 'dark' ? DARK_TILES : LIGHT_TILES;
        tileLayer = L.tileLayer(tileUrl, {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        }).addTo(map);

        const hqIcon = L.divIcon({
            className: 'hq-marker-icon',
            iconSize: [40, 40],
            iconAnchor: [20, 40],
            popupAnchor: [0, -40]
        });

        L.marker([HQ_LAT, HQ_LNG], { icon: hqIcon }).addTo(map)
            .bindPopup('<b>HQ 🛡️ 학동 본부</b><br>출정 준비 완료!');
    }

    // ==============================================
    // 3. 데이터 로딩
    // ==============================================
    function loadData() {
        return Promise.all([
            fetch('db_food.json').then(r => {
                if (!r.ok) throw new Error('db_food.json 로드 실패: ' + r.status);
                return r.json();
            }),
            fetch('db_coffee.json').then(r => {
                if (!r.ok) throw new Error('db_coffee.json 로드 실패: ' + r.status);
                return r.json();
            }),
            fetch('db_bar.json').then(r => {
                if (!r.ok) throw new Error('db_bar.json 로드 실패: ' + r.status);
                return r.json();
            })
        ])
        .then(([food, coffee, bar]) => {
            foodData = food;
            coffeeData = coffee;
            barData = bar;
            allRestaurants = currentMode === 'dark' ? barData : foodData;
            dataLoaded = true;
            buildTypeButtons();
            console.log('데이터 로딩 완료 - food:', foodData.length, 'coffee:', coffeeData.length, 'bar:', barData.length);
        })
        .catch(error => {
            console.error('데이터 로딩 오류:', error);
            alert('데이터를 불러올 수 없습니다.\nLive Server로 열어주세요!\n\n오류: ' + error.message);
        });
    }

    loadData();

    // ==============================================
    // 4. 지도 마커
    // ==============================================
    let mapMarkers = [];
    function clearMapMarkers() {
        if (!map) return;
        mapMarkers.forEach(m => map.removeLayer(m));
        mapMarkers = [];
    }

    function displayMapMarkers(restaurants) {
        if (!map || !restaurants || restaurants.length === 0) return;

        function getIconClassForType(type) {
            switch (type) {
                case '한식': return 'icon-korean';
                case '일식': return 'icon-japanese';
                case '중식': return 'icon-chinese';
                case '양식': return 'icon-western';
                case '카페': return 'icon-cafe';
                case '아시안': return 'icon-asian';
                case '패스트푸드': return 'icon-fast-food';
                case '분식': return 'icon-bunsik';
                case '샐러드&샌드위치': return 'icon-salad-sandwich';
                default: return 'icon-other';
            }
        }

        restaurants.forEach(restaurant => {
            const iconClass = getIconClassForType(restaurant.type);
            const pixelIcon = L.divIcon({
                className: `pixel-marker-icon ${iconClass}`,
                iconSize: [32, 32],
                iconAnchor: [16, 32],
                popupAnchor: [0, -32]
            });

            const marker = L.marker([restaurant.lat, restaurant.lng], { icon: pixelIcon }).addTo(map);
            marker.bindPopup(`<b>${restaurant.name} (${restaurant.type})</b><br>EXP: +${restaurant.rating}<br>시간: ${restaurant.distance_desc}`);
            mapMarkers.push(marker);
        });
    }

    // ==============================================
    // 5. 몬스터 도감
    // ==============================================
    const bestiaryList = document.getElementById('bestiary-list');

    function displayBestiaryList(restaurants) {
        bestiaryList.innerHTML = '';
        if (!restaurants || restaurants.length === 0) {
            bestiaryList.innerHTML = '<p style="color:#ffcc00; text-align:center; padding:20px;">등록된 몬스터가 없습니다.</p>';
            return;
        }
        restaurants.forEach(restaurant => {
            const card = document.createElement('div');
            card.className = 'bestiary-card';

            card.innerHTML = `
                <img src="${restaurant.photo}" alt="${restaurant.name} 몬스터 이미지">
                <h3>No.${restaurant.id} ${restaurant.name}</h3>
                <div class="stats">
                    <span class="type">🍖 타입: ${restaurant.type}</span>
                    <span class="exp">✨ EXP: +${restaurant.rating}</span>
                </div>
            `;

            card.addEventListener('click', () => showBestiaryDetail(restaurant));
            bestiaryList.appendChild(card);
        });
    }

    function showBestiaryDetail(restaurant) {
        const modalBody = document.getElementById('modal-body');

        let difficultyIcon = '🔴 (어려움)';
        if (restaurant.cleanliness >= 4) difficultyIcon = '🟢 (쉬움)';
        else if (restaurant.cleanliness >= 3) difficultyIcon = '🟡 (보통)';

        const menuHtml = restaurant.menu && restaurant.menu.length > 0
            ? restaurant.menu.map(item => `
                <div class="modal-menu-item">
                    <span class="menu-name">${item.name}</span>
                    <span class="menu-price">${parseInt(item.price || 0).toLocaleString()} GOLD</span>
                </div>
            `).join('')
            : '<p style="color:#999">메뉴 정보 없음</p>';

        const reviewsHtml = restaurant.reviews && restaurant.reviews.length > 0
            ? `<div class="modal-reviews">
                    <h4>⚔️ 용사들의 후기</h4>
                    ${restaurant.reviews.map(review => `<div class="modal-review-item">${review}</div>`).join('')}
                </div>`
            : '';

        modalBody.innerHTML = `
            <h3>No.${restaurant.id} ${restaurant.name}</h3>
            <img src="${restaurant.photo}" alt="${restaurant.name} 몬스터 이미지">
            <div class="modal-info">
                <span>🍖 타입: ${restaurant.type}</span>
                <span>✨ 획득 EXP: +${restaurant.rating}</span>
                <span>⏰ 퀘스트 시간: ${restaurant.distance_desc}</span>
                <span>⚔️ 난이도: ${difficultyIcon}</span>
            </div>
            <div class="modal-menu">
                <h4>📜 대표 전리품 (메뉴)</h4>
                ${menuHtml}
            </div>
            ${reviewsHtml}
        `;
        bestiaryModal.classList.add('active');
    }

    // ==============================================
    // 6. 랜덤 뽑기
    // ==============================================
    const typeBtnContainer = document.getElementById('type-btn-group');
    const resultsContainer = document.getElementById('random-results');

    typeBtnContainer.addEventListener('click', (e) => {
        if (!e.target.matches('.type-btn')) return;

        const clickedBtn = e.target;
        const typeButtons = typeBtnContainer.querySelectorAll('.type-btn');
        const isAllBtn = clickedBtn.dataset.type === 'all';
        const allBtn = typeBtnContainer.querySelector('[data-type="all"]');
        const otherButtons = Array.from(typeButtons).filter(btn => btn.dataset.type !== 'all');

        if (isAllBtn) {
            const isNowActive = !allBtn.classList.contains('active');
            allBtn.classList.toggle('active', isNowActive);
            otherButtons.forEach(btn => btn.classList.toggle('active', isNowActive));
        } else {
            clickedBtn.classList.toggle('active');
            const allOthersActive = otherButtons.every(btn => btn.classList.contains('active'));
            allBtn.classList.toggle('active', allOthersActive);
        }
    });

    drawBtn.addEventListener('click', () => {
        const typeButtons = typeBtnContainer.querySelectorAll('.type-btn');
        const selectedTypes = Array.from(typeButtons)
            .filter(btn => btn.classList.contains('active') && btn.dataset.type !== 'all')
            .map(btn => btn.dataset.type);

        let filteredList = [];
        if (selectedTypes.length > 0) {
            filteredList = allRestaurants.filter(r => selectedTypes.includes(r.type));
        }

        let shuffledList = [...filteredList];
        for (let i = shuffledList.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffledList[i], shuffledList[j]] = [shuffledList[j], shuffledList[i]];
        }

        const top3 = shuffledList.slice(0, 3);
        resultsContainer.innerHTML = '';

        if (top3.length > 0) {
            const medals = currentMode === 'dark'
                ? ['🥇 1st LEGENDARY DRINK!', '🥈 2nd EPIC DRINK!', '🥉 3rd RARE DRINK!']
                : ['🥇 1st LEGENDARY MEAL!', '🥈 2nd EPIC MEAL!', '🥉 3rd RARE MEAL!'];
            top3.forEach((item, index) => {
                const resultItem = document.createElement('div');
                resultItem.className = 'result-item';

                let totalGold = 0;
                if (item.menu && item.menu.length > 0) {
                    const priceString = String(item.menu[0].price || '0').replace(/[^0-9]/g, '');
                    totalGold = parseInt(priceString, 10) || 0;
                }

                resultItem.innerHTML = `
                    <span class="medal">${medals[index]}</span>
                    <span class="name">${item.name} (${item.type})</span>
                    <span class="exp-gold">✨ EXP +${item.rating} 💰 GOLD ${totalGold.toLocaleString()}</span>
                `;
                resultsContainer.appendChild(resultItem);
            });
        } else {
            resultsContainer.innerHTML = '<p class="exp-gold">퀘스트 실패! 해당 타입의 몬스터가 없거나 타입을 선택하지 않았습니다.</p>';
        }
    });

    // ==============================================
    // 7. 물약 상점 (커피)
    // ==============================================
    const potionList = document.getElementById('potion-list');

    function displayPotionShop(coffees) {
        potionList.innerHTML = '';
        coffees.forEach(coffee => {
            const card = document.createElement('div');
            card.className = 'potion-card';
            card.style.setProperty('--buff-color', coffee.buff_color);

            const price = coffee.menu && coffee.menu.length > 0
                ? parseInt(String(coffee.menu[0].price || '0').replace(/[^0-9]/g, ''), 10) || 0
                : 0;

            card.innerHTML = `
                <img src="${coffee.photo}" alt="${coffee.name}" class="potion-img">
                <h3>${coffee.name}</h3>
                <div class="potion-buff" style="color:${coffee.buff_color}">${coffee.buff_icon} ${coffee.buff}</div>
                <div class="potion-price">💰 ${price.toLocaleString()} GOLD</div>
            `;

            card.addEventListener('click', () => showPotionDetail(coffee));
            potionList.appendChild(card);
        });
    }

    function showPotionDetail(coffee) {
        const modalBody = document.getElementById('potion-modal-body');

        const menuHtml = coffee.menu.map(item => `
            <div class="modal-menu-item">
                <span class="menu-name">${item.name}</span>
                <span class="menu-price">${parseInt(item.price || 0).toLocaleString()} GOLD</span>
            </div>
        `).join('');

        const reviewsHtml = coffee.reviews && coffee.reviews.length > 0
            ? `<div class="modal-reviews">
                    <h4>📝 용사들의 감정 결과</h4>
                    ${coffee.reviews.map(review => `<div class="modal-review-item">${review}</div>`).join('')}
                </div>`
            : '';

        modalBody.innerHTML = `
            <div class="potion-detail-header" style="border-color:${coffee.buff_color}">
                <span class="potion-detail-icon">${coffee.buff_icon}</span>
                <h3>${coffee.name}</h3>
            </div>
            <img src="${coffee.photo}" alt="${coffee.name}">
            <div class="potion-buff-detail" style="background:${coffee.buff_color}22; border-color:${coffee.buff_color}">
                <div class="buff-name" style="color:${coffee.buff_color}">${coffee.buff_icon} ${coffee.buff}</div>
                <div class="buff-desc">${coffee.buff_desc}</div>
            </div>
            <div class="modal-info">
                <span>⏰ 이동 시간: ${coffee.distance_desc}</span>
                <span>⭐ 등급: ${'★'.repeat(coffee.rating)}${'☆'.repeat(5 - coffee.rating)}</span>
            </div>
            <div class="modal-menu">
                <h4>📜 물약 목록 (메뉴)</h4>
                ${menuHtml}
            </div>
            ${reviewsHtml}
        `;
        potionModal.classList.add('active');
    }

    // ==============================================
    // 8. 스와이프 페이지 전환
    // ==============================================
    const swipeScreens = ['map-screen', 'bestiary-screen', 'randomizer-screen'];
    let touchStartX = 0;
    let touchEndX = 0;
    let touchStartY = 0;
    let touchEndY = 0;

    document.body.addEventListener('touchstart', e => {
        touchStartX = e.changedTouches[0].screenX;
        touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });

    document.body.addEventListener('touchend', e => {
        touchEndX = e.changedTouches[0].screenX;
        touchEndY = e.changedTouches[0].screenY;
        handleSwipe(e);
    });

    function handleSwipe(event) {
        const activeScreen = document.querySelector('.screen.active');
        if (!activeScreen || activeScreen.id === 'splash-screen' || activeScreen.id === 'potion-shop-screen') return;
        if (bestiaryModal && bestiaryModal.classList.contains('active')) return;

        const target = event.target;
        if (target.closest('#map')) return;

        const deltaX = touchEndX - touchStartX;
        const deltaY = touchEndY - touchStartY;
        if (Math.abs(deltaX) < Math.abs(deltaY) || Math.abs(deltaX) < 50) return;

        const currentIndex = swipeScreens.indexOf(activeScreen.id);
        if (currentIndex === -1) return;

        let nextIndex;
        if (deltaX < 0) {
            nextIndex = (currentIndex + 1) % swipeScreens.length;
        } else {
            nextIndex = (currentIndex - 1 + swipeScreens.length) % swipeScreens.length;
        }

        const nextScreenId = swipeScreens[nextIndex];
        showScreen(nextScreenId);
        if (nextScreenId === 'bestiary-screen') {
            displayBestiaryList(allRestaurants);
        }
    }

    showScreen('splash-screen');
});
