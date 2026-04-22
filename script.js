const UI = {
    surahSelect: document.getElementById('surah-select'),
    ayahStart: document.getElementById('ayah-start'),
    ayahEnd: document.getElementById('ayah-end'),
    startBtn: document.getElementById('start-btn'),
    setupSection: document.getElementById('setup-section'),
    memorizeSection: document.getElementById('memorize-section'),
    loadingOverlay: document.getElementById('loading-overlay'),
    backBtn: document.getElementById('back-btn'),
    currentSurahTitle: document.getElementById('current-surah-title'),
    ayahDisplay: document.getElementById('ayah-display'),
    toggleMaskBtn: document.getElementById('toggle-mask-btn'),
    revealWordBtn: document.getElementById('reveal-word-btn'),
    revealAyahBtn: document.getElementById('reveal-ayah-btn'),
};

let surahsData = [];
let currentAyahsData = [];
let wordsElements = [];
let isAllMasked = true;

// Initialize
async function init() {
    showLoading();
    try {
        const response = await fetch('https://api.alquran.cloud/v1/surah');
        const data = await response.json();
        if (data.code === 200) {
            surahsData = data.data;
            populateSurahs();
            UI.surahSelect.disabled = false;
        }
    } catch (error) {
        console.error("Error fetching surahs:", error);
        alert("حدث خطأ أثناء تحميل البيانات. يرجى التحقق من اتصالك بالإنترنت.");
    } finally {
        hideLoading();
    }
}

function populateSurahs() {
    UI.surahSelect.innerHTML = '<option value="">-- اختر السورة --</option>';
    surahsData.forEach(surah => {
        const option = document.createElement('option');
        option.value = surah.number;
        option.textContent = `${surah.number}. سورة ${surah.name.replace('سُورَةُ ', '')}`;
        UI.surahSelect.appendChild(option);
    });
}

UI.surahSelect.addEventListener('change', (e) => {
    const surahId = parseInt(e.target.value);
    if (!surahId) {
        UI.ayahStart.disabled = true;
        UI.ayahEnd.disabled = true;
        UI.startBtn.disabled = true;
        UI.ayahStart.innerHTML = '<option value="">--</option>';
        UI.ayahEnd.innerHTML = '<option value="">--</option>';
        return;
    }

    const surah = surahsData.find(s => s.number === surahId);
    const numAyahs = surah.numberOfAyahs;

    let options = '';
    for (let i = 1; i <= numAyahs; i++) {
        options += `<option value="${i}">${i}</option>`;
    }

    UI.ayahStart.innerHTML = options;
    UI.ayahEnd.innerHTML = options;
    
    // Set default end ayah to the last one
    UI.ayahEnd.value = numAyahs;

    UI.ayahStart.disabled = false;
    UI.ayahEnd.disabled = false;
    UI.startBtn.disabled = false;
});

// Ensure start <= end
UI.ayahStart.addEventListener('change', () => {
    const start = parseInt(UI.ayahStart.value);
    const end = parseInt(UI.ayahEnd.value);
    if (start > end) {
        UI.ayahEnd.value = start;
    }
});

UI.ayahEnd.addEventListener('change', () => {
    const start = parseInt(UI.ayahStart.value);
    const end = parseInt(UI.ayahEnd.value);
    if (end < start) {
        UI.ayahStart.value = end;
    }
});

UI.startBtn.addEventListener('click', async () => {
    const surahId = parseInt(UI.surahSelect.value);
    const start = parseInt(UI.ayahStart.value);
    const end = parseInt(UI.ayahEnd.value);

    if (!surahId || !start || !end) return;

    showLoading();
    try {
        const response = await fetch(`https://api.alquran.cloud/v1/surah/${surahId}/quran-uthmani`);
        const data = await response.json();
        
        if (data.code === 200) {
            // Filter ayahs based on selection
            const surahName = data.data.name;
            currentAyahsData = data.data.ayahs.filter(a => a.numberInSurah >= start && a.numberInSurah <= end);
            
            // Remove Bismillah from the first ayah if it's not Al-Fatihah or At-Tawbah and we are at Ayah 1
            if (surahId !== 1 && surahId !== 9 && start === 1) {
                const bismillah = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ";
                if (currentAyahsData[0].text.startsWith(bismillah)) {
                    currentAyahsData[0].text = currentAyahsData[0].text.replace(bismillah, "");
                }
            }

            renderMemorizationView(surahName);
            
            UI.setupSection.classList.remove('active');
            UI.setupSection.classList.add('hidden');
            
            setTimeout(() => {
                UI.memorizeSection.classList.remove('hidden');
                UI.memorizeSection.classList.add('active');
            }, 300);
        }
    } catch (error) {
        console.error("Error fetching ayahs:", error);
        alert("حدث خطأ أثناء جلب الآيات.");
    } finally {
        hideLoading();
    }
});

UI.backBtn.addEventListener('click', () => {
    UI.memorizeSection.classList.remove('active');
    UI.memorizeSection.classList.add('hidden');
    
    setTimeout(() => {
        UI.setupSection.classList.remove('hidden');
        UI.setupSection.classList.add('active');
        UI.ayahDisplay.innerHTML = '';
        wordsElements = [];
    }, 300);
});

function renderMemorizationView(surahName) {
    UI.currentSurahTitle.textContent = surahName;
    UI.ayahDisplay.innerHTML = '';
    wordsElements = [];
    isAllMasked = true;
    updateMaskIcon();

    currentAyahsData.forEach(ayah => {
        const words = ayah.text.split(' ');
        
        words.forEach(wordText => {
            if (!wordText.trim()) return;
            const wordSpan = document.createElement('span');
            wordSpan.className = 'word masked';
            wordSpan.textContent = wordText;
            
            wordSpan.addEventListener('click', function() {
                this.classList.remove('masked');
                this.classList.add('active');
                setTimeout(() => this.classList.remove('active'), 1000);
            });
            
            UI.ayahDisplay.appendChild(wordSpan);
            wordsElements.push(wordSpan);
        });

        // Add Ayah Number
        const numSpan = document.createElement('span');
        numSpan.className = 'ayah-number masked';
        numSpan.textContent = toArabicNumerals(ayah.numberInSurah);
        numSpan.addEventListener('click', function() {
            this.classList.remove('masked');
        });
        UI.ayahDisplay.appendChild(numSpan);
        wordsElements.push(numSpan);
    });
}

function toArabicNumerals(num) {
    const arabicNumbers = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return num.toString().split('').map(char => arabicNumbers[parseInt(char)]).join('');
}

UI.toggleMaskBtn.addEventListener('click', () => {
    isAllMasked = !isAllMasked;
    wordsElements.forEach(el => {
        if (isAllMasked) {
            el.classList.add('masked');
        } else {
            el.classList.remove('masked');
        }
    });
    updateMaskIcon();
});

function updateMaskIcon() {
    UI.toggleMaskBtn.innerHTML = isAllMasked ? '<i class="fa-solid fa-eye"></i>' : '<i class="fa-solid fa-eye-slash"></i>';
    UI.toggleMaskBtn.title = isAllMasked ? 'إظهار الكل' : 'إخفاء الكل';
}

UI.revealWordBtn.addEventListener('click', () => {
    const firstMasked = wordsElements.find(el => el.classList.contains('masked'));
    if (firstMasked) {
        firstMasked.classList.remove('masked');
        firstMasked.classList.add('active');
        setTimeout(() => firstMasked.classList.remove('active'), 1000);
        
        // Scroll into view if needed
        firstMasked.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
});

UI.revealAyahBtn.addEventListener('click', () => {
    // Find the first masked word, and unmask everything up to the next ayah number
    const firstMaskedIndex = wordsElements.findIndex(el => el.classList.contains('masked'));
    if (firstMaskedIndex !== -1) {
        let i = firstMaskedIndex;
        while (i < wordsElements.length) {
            const el = wordsElements[i];
            el.classList.remove('masked');
            if (el.classList.contains('ayah-number')) {
                break;
            }
            i++;
        }
        wordsElements[firstMaskedIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
});

function showLoading() {
    UI.loadingOverlay.classList.remove('hidden');
}

function hideLoading() {
    UI.loadingOverlay.classList.add('hidden');
}

// Start
init();
