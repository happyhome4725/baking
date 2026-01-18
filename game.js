// 서비스 워커 등록
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('Service Worker registered'))
            .catch(err => console.log('Service Worker registration failed', err));
    });
}

// 게임 상태 관리
const state = {
    score: 0,
    currentScreen: 'loading',
    avatar: {
        gender: 'male',
        skin: '#FFDFC4',
        hairStyle: 'short',
        hairColor: '#2C1810',
        eyes: 'normal',
        nose: 'small',
        mouth: 'smile',
        clothes: '#FF6B9D'
    },
    unlockedIngredients: ['밀가루', '크림', '설탕', '달걀', '우유'],
    allIngredients: [
        { name: '밀가루', icon: '🌾' },
        { name: '크림', icon: '🥛' },
        { name: '설탕', icon: '🍬' },
        { name: '달걀', icon: '🥚' },
        { name: '우유', icon: '🥛' },
        { name: '버터', icon: '🧈' },
        { name: '딸기', icon: '🍓' },
        { name: '초콜릿', icon: '🍫' },
        { name: '블루베리', icon: '🫐' },
        { name: '바닐라', icon: '🌿' },
        { name: '꿀', icon: '🍯' },
        { name: '소금', icon: '🧂' },
        { name: '효모', icon: '🍞' }
    ],
    recipes: [
        { name: '플레인 빵', icon: '🍞', ingredients: ['밀가루', '설탕', '달걀', '우유'], time: 10 },
        { name: '부드러운 크림 케이크', icon: '🍰', ingredients: ['밀가루', '설탕', '크림', '달걀'], time: 15 },
        { name: '딸기 쇼트케이크', icon: '🍓', ingredients: ['밀가루', '설탕', '크림', '딸기'], time: 20 },
        { name: '초코 브라우니', icon: '🍫', ingredients: ['밀가루', '설탕', '달걀', '초콜릿'], time: 25 },
        { name: '블루베리 머핀', icon: '🫐', ingredients: ['밀가루', '설탕', '우유', '블루베리'], time: 12 }
    ],
    currentRecipe: null,
    selectedIngredients: [],
    isMixing: false,
    mixCount: 0,
    requiredMix: 10,
    isBaking: false,
    bakeTime: 0
};

// DOM 요소
const screens = {
    loading: document.getElementById('loading-screen'),
    avatar: document.getElementById('avatar-screen'),
    game: document.getElementById('game-screen')
};

// 초기화
window.addEventListener('DOMContentLoaded', () => {
    initLoading();
    initAvatarCustomization();
    initGameLogic();
});

// 로딩 화면
function initLoading() {
    let progress = 0;
    const bar = document.querySelector('.loading-progress');
    const interval = setInterval(() => {
        progress += 5;
        bar.style.width = `${progress}%`;
        if (progress >= 100) {
            clearInterval(interval);
            switchScreen('avatar');
        }
    }, 100);
}

function switchScreen(screenName) {
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[screenName].classList.add('active');
    state.currentScreen = screenName;

    if (screenName === 'game') {
        renderAvatar('game-avatar');
        resetGameStage();
    }
}

// 아바타 커스터마이징
function initAvatarCustomization() {
    const preview = document.getElementById('avatar-body');

    // 옵션 버튼들에 이벤트 리스너 추가
    setupOptionGroup('gender-options', 'gender');
    setupOptionGroup('skin-options', 'skin', true);
    setupOptionGroup('hair-options', 'hairStyle');
    setupOptionGroup('haircolor-options', 'hairColor', true);
    setupOptionGroup('eyes-options', 'eyes');
    setupOptionGroup('nose-options', 'nose');
    setupOptionGroup('mouth-options', 'mouth');
    setupOptionGroup('clothes-options', 'clothes', true);

    function setupOptionGroup(id, property, isColor = false) {
        const container = document.getElementById(id);
        const buttons = container.querySelectorAll(isColor ? '.color-btn' : '.option-btn');

        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                buttons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.avatar[property] = btn.dataset.value;
                renderAvatar('avatar-body');
            });
        });
    }

    renderAvatar('avatar-body');

    document.getElementById('start-game').addEventListener('click', () => {
        switchScreen('game');
    });
}

function renderAvatar(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const { gender, skin, hairStyle, hairColor, eyes, nose, mouth, clothes } = state.avatar;

    container.innerHTML = `
        <div class="avatar-body">
            <div class="av-head" style="background: ${skin}">
                <div class="av-hair ${hairStyle}" style="background: ${hairColor}"></div>
                <div class="av-eyes">
                    <div class="av-eye ${eyes}"></div>
                    <div class="av-eye ${eyes}"></div>
                </div>
                <div class="av-nose ${nose}"></div>
                <div class="av-mouth">${getMouthChar(mouth)}</div>
            </div>
            <div class="av-torso" style="background: ${clothes}">
                <div class="av-arm left"></div>
                <div class="av-arm right"></div>
            </div>
        </div>
    `;
}

function getMouthChar(style) {
    const mouths = { smile: '◡', open: '○', cat: 'ω', line: '—' };
    return mouths[style] || '◡';
}

// 게임 로직
function initGameLogic() {
    // 요리책 관련
    const cookbook = document.getElementById('cookbook');
    const bookCover = document.getElementById('book-cover');
    const bookPages = document.getElementById('book-pages');

    cookbook.addEventListener('click', (e) => {
        if (e.target.closest('#close-book')) {
            bookPages.classList.remove('active');
            return;
        }
        bookPages.classList.add('active');
        renderRecipeList();
    });

    document.getElementById('close-book').addEventListener('click', (e) => {
        e.stopPropagation();
        bookPages.classList.remove('active');
    });

    // 냉장고 관련
    const fridge = document.getElementById('fridge');
    const fridgeInside = document.getElementById('fridge-inside');

    fridge.addEventListener('click', (e) => {
        if (e.target.closest('#close-fridge')) {
            fridgeInside.classList.remove('active');
            return;
        }
        fridgeInside.classList.add('active');
        renderFridgeIngredients();
    });

    document.getElementById('close-fridge').addEventListener('click', (e) => {
        e.stopPropagation();
        fridgeInside.classList.remove('active');
    });

    // 젓기 버튼
    const mixBtn = document.getElementById('mix-btn');
    mixBtn.addEventListener('click', () => {
        if (state.isMixing || !state.currentRecipe) return;

        state.isMixing = true;
        const gameAvatar = document.querySelector('#game-avatar .avatar-body');
        gameAvatar.classList.add('stirring');

        state.mixCount++;
        const progress = (state.mixCount / state.requiredMix) * 100;
        document.getElementById('bowl-contents').style.height = `${progress}%`;

        setTimeout(() => {
            gameAvatar.classList.remove('stirring');
            state.isMixing = false;

            if (state.mixCount >= state.requiredMix) {
                // 반죽 완성 - 오븐 활성화
                mixBtn.disabled = true;
                document.getElementById('time-input').disabled = false;
                document.getElementById('start-oven').disabled = false;
                alert('반죽이 완성되었습니다! 이제 오븐에 구워주세요.');
            }
        }, 500);
    });

    // 오븐 관련
    const startOvenBtn = document.getElementById('start-oven');
    startOvenBtn.addEventListener('click', () => {
        const timeInput = document.getElementById('time-input');
        const userTime = parseInt(timeInput.value);

        if (isNaN(userTime) || userTime <= 0) {
            alert('시간을 입력해주세요!');
            return;
        }

        startBaking(userTime);
    });

    // 나가기 버튼
    document.getElementById('exit-btn').addEventListener('click', () => {
        if (confirm('정말 나갈까요? 점수가 초기화됩니다.')) {
            state.score = 0;
            document.getElementById('score').innerText = '0';
            switchScreen('avatar');
        }
    });

    // 레시피 닫기
    document.getElementById('recipe-close').addEventListener('click', () => {
        document.getElementById('current-recipe').classList.remove('active');
        state.currentRecipe = null;
        resetGameStage();
    });
}

function renderRecipeList() {
    const list = document.getElementById('recipe-list');
    list.innerHTML = state.recipes.map((recipe, index) => `
        <div class="recipe-item" onclick="selectRecipe(${index})">
            ${recipe.icon} ${recipe.name}
        </div>
    `).join('');
}

window.selectRecipe = function (index) {
    const recipe = state.recipes[index];
    state.currentRecipe = recipe;

    document.getElementById('recipe-name').innerText = recipe.name;
    document.getElementById('recipe-details').innerHTML = `
        <p>필요한 재료: ${recipe.ingredients.join(', ')}</p>
        <p>조리 시간: ${recipe.time}초</p>
    `;
    document.getElementById('current-recipe').classList.add('active');
    document.getElementById('book-pages').classList.remove('active');

    resetGameStage();
};

function renderFridgeIngredients() {
    const shelves = document.getElementById('fridge-shelves');

    const ingredientsToShow = state.allIngredients.filter(ing =>
        state.unlockedIngredients.includes(ing.name)
    );

    shelves.innerHTML = ingredientsToShow.map(ing => {
        const isSelected = state.selectedIngredients.includes(ing.name);
        return `
            <div class="ingredient-item ${isSelected ? 'selected' : ''}" onclick="toggleIngredient('${ing.name}')">
                <div class="ingredient-icon">${ing.icon}</div>
                <div>${ing.name}</div>
            </div>
        `;
    }).join('');
}

window.toggleIngredient = function (name) {
    if (!state.currentRecipe) {
        alert('먼저 레시피를 선택해주세요!');
        return;
    }

    const index = state.selectedIngredients.indexOf(name);
    if (index > -1) {
        state.selectedIngredients.splice(index, 1);
    } else {
        state.selectedIngredients.push(name);
    }

    updateSelectedIngredientsUI();
    renderFridgeIngredients();

    // 재료가 다 모였는지 확인
    checkIngredients();
};

function updateSelectedIngredientsUI() {
    const container = document.getElementById('selected-ingredients');
    container.innerHTML = state.selectedIngredients.map(name => {
        const item = state.allIngredients.find(i => i.name === name);
        return `<span>${item.icon}</span>`;
    }).join(' ');
}

function checkIngredients() {
    if (!state.currentRecipe) return;

    const required = state.currentRecipe.ingredients;
    const hasAll = required.every(ing => state.selectedIngredients.includes(ing));
    const hasNoExtra = state.selectedIngredients.every(ing => required.includes(ing));

    if (hasAll && hasNoExtra) {
        document.getElementById('mix-btn').disabled = false;
    } else {
        document.getElementById('mix-btn').disabled = true;
    }
}

function startBaking(userTime) {
    state.isBaking = true;
    document.getElementById('start-oven').disabled = true;
    document.getElementById('time-input').disabled = true;

    let timeLeft = userTime;
    const timerDisplay = document.getElementById('oven-timer');
    const ovenContent = document.getElementById('oven-content');

    ovenContent.innerText = state.currentRecipe.icon;
    ovenContent.style.animation = 'pulse 1s infinite alternate';

    const interval = setInterval(() => {
        timeLeft--;
        const mins = Math.floor(timeLeft / 60).toString().padStart(2, '0');
        const secs = (timeLeft % 60).toString().padStart(2, '0');
        timerDisplay.innerText = `${mins}:${secs}`;

        if (timeLeft <= 0) {
            clearInterval(interval);
            finishBaking(userTime);
        }
    }, 1000);
}

function finishBaking(userTime) {
    state.isBaking = false;
    const targetTime = state.currentRecipe.time;
    let result = '';
    let success = false;

    if (userTime === targetTime) {
        result = `완벽해요! ✨ ${state.currentRecipe.name}이(가) 정말 맛있게 만들어졌습니다!`;
        success = true;
    } else if (userTime > targetTime) {
        result = `아차! 너무 오래 구워서 ${state.currentRecipe.name}이(가) 다 타버렸어요... 🔥`;
    } else {
        result = `이런! ${state.currentRecipe.name}이(가) 덜 익어서 푸석푸석해요... 🧊`;
    }

    alert(result);

    if (success) {
        updateScore(10);
    }

    resetGameStage();
}

function updateScore(points) {
    state.score += points;
    document.getElementById('score').innerText = state.score;

    // 30, 60, 90... 등 10의 배수이면서 3의 배수(즉 30의 배수)일 때 새 재료 해금
    // 요청사항: "점수가 30,60,90 등 3의 배수이지만 끝이 0으로 끝날 때" -> 30, 60, 90, 120... (30의 배수)
    if (state.score > 0 && state.score % 30 === 0) {
        unlockNewIngredient();
    }
}

function unlockNewIngredient() {
    const locked = state.allIngredients.filter(ing => !state.unlockedIngredients.includes(ing.name));
    if (locked.length > 0) {
        const newItem = locked[Math.floor(Math.random() * locked.length)];
        state.unlockedIngredients.push(newItem.name);

        const modal = document.getElementById('unlock-modal');
        const itemDisplay = document.getElementById('unlocked-item');
        itemDisplay.innerHTML = `<div style="font-size: 50px">${newItem.icon}</div><h3>${newItem.name}</h3>`;
        modal.style.display = 'flex';

        document.getElementById('close-unlock').onclick = () => {
            modal.style.display = 'none';
        };
    }
}

function resetGameStage() {
    state.selectedIngredients = [];
    state.mixCount = 0;
    state.isMixing = false;
    state.isBaking = false;

    updateSelectedIngredientsUI();
    document.getElementById('bowl-contents').style.height = '0%';
    document.getElementById('mix-btn').disabled = true;
    document.getElementById('time-input').disabled = true;
    document.getElementById('time-input').value = '';
    document.getElementById('start-oven').disabled = true;
    document.getElementById('oven-timer').innerText = '00:00';
    document.getElementById('oven-content').innerText = '';
    document.getElementById('oven-content').style.animation = 'none';

    if (document.getElementById('fridge-inside').classList.contains('active')) {
        renderFridgeIngredients();
    }
}
