// DOM Elements
const addHabitBtn = document.getElementById('addHabitBtn');
const addHabitModal = document.getElementById('addHabitModal');
const closeModal = document.getElementById('closeModal');
const habitForm = document.getElementById('habitForm');
const habitNameInput = document.getElementById('habitNameInput');
const habitsGrid = document.getElementById('habitsGrid');
const emptyState = document.getElementById('emptyState');
const habitDetails = document.getElementById('habitDetails');
const habitName = document.getElementById('habitName');
const currentStreak = document.getElementById('currentStreak');
const longestStreak = document.getElementById('longestStreak');
const totalCompletions = document.getElementById('totalCompletions');
const heatmapGrid = document.getElementById('heatmapGrid');
const deleteHabitBtn = document.getElementById('deleteHabitBtn');

// Data
let habits = [];
let selectedHabitId = null;

// Load Habits from Local Storage
function loadHabits() {
    const savedHabits = localStorage.getItem('habits');
    if (savedHabits) {
        habits = JSON.parse(savedHabits);
        renderHabits();
        if (habits.length > 0) {
            selectHabit(habits[0].id);
        }
    }
}

// Save Habits to Local Storage
function saveHabits() {
    localStorage.setItem('habits', JSON.stringify(habits));
}

// Generate Unique ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Format Date (YYYY-MM-DD)
function formatDate(date) {
    return date.toISOString().split('T')[0];
}

// Add Habit
function addHabit(e) {
    e.preventDefault();
    
    const name = habitNameInput.value.trim();
    if (!name) return;
    
    const newHabit = {
        id: generateId(),
        name: name,
        completions: {}, // { "2024-01-01": true, ... }
        createdAt: Date.now()
    };
    
    habits.push(newHabit);
    saveHabits();
    renderHabits();
    selectHabit(newHabit.id);
    closeAddHabitModal();
    habitForm.reset();
}

// Delete Habit
function deleteHabit() {
    if (!selectedHabitId) return;
    
    if (confirm('Are you sure you want to delete this habit?')) {
        habits = habits.filter(h => h.id !== selectedHabitId);
        saveHabits();
        renderHabits();
        
        if (habits.length > 0) {
            selectHabit(habits[0].id);
        } else {
            selectedHabitId = null;
            habitName.textContent = 'Select a habit';
            updateStats(null);
            heatmapGrid.innerHTML = '';
        }
    }
}

// Render Habits
function renderHabits() {
    if (habits.length === 0) {
        emptyState.classList.remove('hidden');
        habitsGrid.innerHTML = '';
        return;
    }
    
    emptyState.classList.add('hidden');
    habitsGrid.innerHTML = '';
    
    habits.forEach(habit => {
        const card = document.createElement('div');
        card.className = `habit-card ${habit.id === selectedHabitId ? 'active' : ''}`;
        card.onclick = () => selectHabit(habit.id);
        
        const stats = calculateStats(habit);
        
        card.innerHTML = `
            <div class="habit-card-name">${habit.name}</div>
            <div class="habit-card-stats">
                🔥 ${stats.currentStreak} day streak • ${stats.totalCompletions} total
            </div>
        `;
        
        habitsGrid.appendChild(card);
    });
}

// Select Habit
function selectHabit(habitId) {
    selectedHabitId = habitId;
    const habit = habits.find(h => h.id === habitId);
    
    if (!habit) return;
    
    habitName.textContent = habit.name;
    renderHabits();
    updateStats(habit);
    renderHeatmap(habit);
}

// Calculate Stats
function calculateStats(habit) {
    const completions = Object.keys(habit.completions).filter(date => habit.completions[date]);
    const totalCompletions = completions.length;
    
    // Calculate current streak
    let currentStreakCount = 0;
    const today = new Date();
    let checkDate = new Date(today);
    
    while (true) {
        const dateStr = formatDate(checkDate);
        if (habit.completions[dateStr]) {
            currentStreakCount++;
            checkDate.setDate(checkDate.getDate() - 1);
        } else {
            break;
        }
    }
    
    // Calculate longest streak
    let longestStreakCount = 0;
    let tempStreak = 0;
    const sortedDates = completions.sort();
    
    for (let i = 0; i < sortedDates.length; i++) {
        if (i === 0) {
            tempStreak = 1;
        } else {
            const prevDate = new Date(sortedDates[i - 1]);
            const currDate = new Date(sortedDates[i]);
            const diffDays = Math.floor((currDate - prevDate) / (1000 * 60 * 60 * 24));
            
            if (diffDays === 1) {
                tempStreak++;
            } else {
                longestStreakCount = Math.max(longestStreakCount, tempStreak);
                tempStreak = 1;
            }
        }
    }
    longestStreakCount = Math.max(longestStreakCount, tempStreak);
    
    return {
        currentStreak: currentStreakCount,
        longestStreak: longestStreakCount,
        totalCompletions: totalCompletions
    };
}

// Update Stats Display
function updateStats(habit) {
    if (!habit) {
        currentStreak.textContent = '0';
        longestStreak.textContent = '0';
        totalCompletions.textContent = '0';
        return;
    }
    
    const stats = calculateStats(habit);
    currentStreak.textContent = stats.currentStreak;
    longestStreak.textContent = stats.longestStreak;
    totalCompletions.textContent = stats.totalCompletions;
}

// Render Heatmap (Last 90 days)
function renderHeatmap(habit) {
    heatmapGrid.innerHTML = '';
    
    const today = new Date();
    const daysToShow = 90;
    
    for (let i = daysToShow - 1; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = formatDate(date);
        
        const dayBox = document.createElement('div');
        dayBox.className = 'heatmap-day';
        dayBox.dataset.date = dateStr;
        
        // Determine level (0-4)
        const isCompleted = habit.completions[dateStr];
        const level = isCompleted ? 4 : 0;
        dayBox.classList.add(`level-${level}`);
        
        // Toggle completion on click
        dayBox.onclick = () => toggleCompletion(habit.id, dateStr);
        
        heatmapGrid.appendChild(dayBox);
    }
}

// Toggle Completion
function toggleCompletion(habitId, dateStr) {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return;
    
    if (habit.completions[dateStr]) {
        delete habit.completions[dateStr];
    } else {
        habit.completions[dateStr] = true;
    }
    
    saveHabits();
    renderHabits();
    updateStats(habit);
    renderHeatmap(habit);
}

// Open Add Habit Modal
function openAddHabitModal() {
    addHabitModal.classList.remove('hidden');
    habitNameInput.focus();
}

// Close Add Habit Modal
function closeAddHabitModal() {
    addHabitModal.classList.add('hidden');
}

// Event Listeners
addHabitBtn.addEventListener('click', openAddHabitModal);
closeModal.addEventListener('click', closeAddHabitModal);
habitForm.addEventListener('submit', addHabit);
deleteHabitBtn.addEventListener('click', deleteHabit);

// Close modal on outside click
addHabitModal.addEventListener('click', (e) => {
    if (e.target === addHabitModal) {
        closeAddHabitModal();
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !addHabitModal.classList.contains('hidden')) {
        closeAddHabitModal();
    }
});

// Initialize App
loadHabits();
