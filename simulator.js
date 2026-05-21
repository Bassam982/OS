/**
 * Page Replacement Algorithms Simulator - UI Controller
 * Handles user interactions, visualization, and step-by-step execution
 */

class SimulatorUI {
    constructor() {
        this.currentAlgorithm = 'FIFO';
        this.simulator = null;
        this.currentStep = 0;
        this.pageSequence = [];
        this.results = {};
        this.isPlaying = false;
        this.autoPlaySpeed = 500;
        this.autoPlayTimeout = null;

        this.initializeEventListeners();
        this.loadDefaultSequence();
        document.getElementById('speed').dispatchEvent(new Event('input'));
    }

    /**
     * Initialize all event listeners
     */
    initializeEventListeners() {
        // Control buttons
        document.getElementById('loadButton').addEventListener('click', () => this.loadSequence());
        document.getElementById('resetButton').addEventListener('click', () => this.reset());
        document.getElementById('autoPlayButton').addEventListener('click', () => this.startAutoPlay());
        document.getElementById('pauseButton').addEventListener('click', () => this.pauseAutoPlay());

        // Execution controls
        document.getElementById('prevButton').addEventListener('click', () => this.previousStep());
        document.getElementById('nextButton').addEventListener('click', () => this.nextStep());
        document.getElementById('runAllButton').addEventListener('click', () => this.runAll());

        // Algorithm selection
        document.querySelectorAll('.algo-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.selectAlgorithm(e.target.dataset.algo));
        });

        // Speed control
        document.getElementById('speed').addEventListener('input', (e) => {
            this.autoPlaySpeed = 2100 - parseInt(e.target.value);
            const speedMap = { 100: 'Very Slow', 500: 'Slow', 800: 'Normal', 1200: 'Fast', 2000: 'Very Fast' };
            const closestSpeed = Object.keys(speedMap).reduce((prev, curr) => 
                Math.abs(curr - e.target.value) < Math.abs(prev - e.target.value) ? curr : prev
            );
            document.getElementById('speedLabel').textContent = speedMap[closestSpeed] || 'Normal';
        });
    }

    /**
     * Load and parse page sequence
     */
    loadSequence() {
        const input = document.getElementById('pageSequence').value.trim();
        const numFrames = parseInt(document.getElementById('numFrames').value);

        if (!input) {
            alert('Please enter a page reference sequence');
            return;
        }

        try {
            this.pageSequence = input.split(',').map(x => {
                const num = parseInt(x.trim());
                if (isNaN(num) || num < 0) throw new Error();
                return num;
            });

            if (this.pageSequence.length === 0) throw new Error();

            this.simulator = new PageReplacementSimulator(this.pageSequence, numFrames);
            this.results = this.simulator.runAllAlgorithms();
            this.currentStep = 0;

            // Disable execution buttons initially
            document.getElementById('prevButton').disabled = true;
            document.getElementById('nextButton').disabled = this.pageSequence.length === 0;
            document.getElementById('runAllButton').disabled = false;

            // Reset to first algorithm and display
            this.selectAlgorithm('FIFO');

            // Display reference string
            this.updateReferenceDisplay();

            alert('Sequence loaded successfully!');
        } catch (error) {
            alert('Invalid input! Please enter valid page numbers separated by commas.');
        }
    }

    /**
     * Load default sequence
     */
    loadDefaultSequence() {
        document.getElementById('pageSequence').value = '7,0,1,2,0,3,0,4,2,3,0,3,2,1,2,0,1,7,0,1';
        document.getElementById('numFrames').value = '3';
    }

    /**
     * Select algorithm and update display
     */
    selectAlgorithm(algoName) {
        this.currentAlgorithm = algoName;

        // Update button states
        document.querySelectorAll('.algo-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.algo === algoName) {
                btn.classList.add('active');
            }
        });

        // Don't reset step - keep current progress
        this.updateDisplay();
    }

    /**
     * Update display for current step
     */
    updateDisplay() {
        if (!this.simulator) return;

        const algoResults = this.results[this.currentAlgorithm];
        if (!algoResults) return;

        const step = this.currentStep;
        const isPastEnd = step >= this.pageSequence.length;

        if (isPastEnd) {
            this.displayFinalStats();
            this.buildFramesTable(); // Still show the complete table
        } else {
            const currentResult = algoResults.history[step];
            this.updateCurrentInfo(currentResult, step);
            this.buildFramesTable(); // Build table with history up to current step
        }

        // Update buttons
        document.getElementById('prevButton').disabled = step === 0;
        document.getElementById('nextButton').disabled = isPastEnd;
        document.getElementById('runAllButton').disabled = !this.simulator;

        this.updateReferenceDisplay();
        this.updateExecutionLog();
        this.updateStatistics();
    }

    /**
     * Update current info display
     */
    updateCurrentInfo(result, step) {
        document.getElementById('currentPage').textContent = result.pageNumber;
        document.getElementById('currentStep').textContent = step + 1;

        // Calculate stats up to current step
        const algoResults = this.results[this.currentAlgorithm];
        let faults = 0, hits = 0;
        for (let i = 0; i <= step; i++) {
            if (algoResults.history[i].type === 'fault') faults++;
            else hits++;
        }

        document.getElementById('pageFaults').textContent = faults;
        document.getElementById('pageHits').textContent = hits;
        const total = faults + hits;
        document.getElementById('hitRatio').textContent = total > 0 ? ((hits / total) * 100).toFixed(1) + '%' : '0%';
    }

    /**
     * Update frame visualization (Table Format)
     */
    updateFrameDisplay(frames) {
        // This will be called to update the reference string instead
        // The table is built in updateDisplay
    }

    /**
     * Build and display frames table with historical data
     */
    buildFramesTable() {
        if (!this.simulator) return;

        const algoResults = this.results[this.currentAlgorithm];
        if (!algoResults) return;

        const numFrames = parseInt(document.getElementById('numFrames').value);
        const stepsToShow = this.currentStep + 1; // Include current step

        // Build table header with page references and step numbers
        const headerRow = document.getElementById('stepsHeader');
        headerRow.innerHTML = '<th>Frame</th>';
        
        for (let step = 0; step < stepsToShow; step++) {
            const th = document.createElement('th');
            const pageRef = this.pageSequence[step];
            th.innerHTML = `<div style="font-size: 14px; font-weight: bold;">${pageRef}</div><div style="font-size: 11px; opacity: 0.8;">S${step + 1}</div>`;
            th.title = `Step ${step + 1}: Page Reference = ${pageRef}`;
            if (step === this.currentStep) {
                th.style.background = '#2980b9';
                th.style.fontWeight = 'bold';
                th.style.fontSize = '14px';
            }
            headerRow.appendChild(th);
        }

        // Build frame rows
        const tableBody = document.getElementById('framesTableBody');
        tableBody.innerHTML = '';

        for (let frameIdx = 0; frameIdx < numFrames; frameIdx++) {
            const row = document.createElement('tr');
            
            // Frame label
            const labelCell = document.createElement('td');
            labelCell.className = 'frame-label-cell';
            labelCell.textContent = `F${frameIdx}`;
            row.appendChild(labelCell);

            // Show frame contents for each step
            for (let step = 0; step < stepsToShow; step++) {
                const cell = document.createElement('td');
                const result = algoResults.history[step];
                
                if (frameIdx < result.frames.length) {
                    // Frame has a page (may include * for reference bit)
                    const frameContent = result.frames[frameIdx];
                    cell.textContent = frameContent;
                    cell.className = 'frame-content';
                    
                    // For Clock algorithm, add styling for starred pages
                    if (frameContent && frameContent.toString().includes('*')) {
                        cell.classList.add('frame-starred');
                        cell.title = `Page has reference bit set`;
                    }
                } else {
                    // Frame is empty
                    cell.textContent = '—';
                    cell.className = 'empty';
                }
                
                row.appendChild(cell);
            }

            tableBody.appendChild(row);
        }

        // Build faults row as a table row
        this.addFaultsRowToTable(algoResults, stepsToShow);
    }

    /**
     * Add faults row as a table row with cells
     */
    addFaultsRowToTable(algoResults, stepsToShow) {
        const tableBody = document.getElementById('framesTableBody');
        const faultsRow = document.createElement('tr');
        faultsRow.className = 'faults-row-tr';

        // Label cell
        const labelCell = document.createElement('td');
        labelCell.className = 'frame-label-cell faults-label';
        labelCell.textContent = 'Faults';
        faultsRow.appendChild(labelCell);

        // Fault markers for each step
        for (let step = 0; step < stepsToShow && step < algoResults.history.length; step++) {
            const result = algoResults.history[step];
            const cell = document.createElement('td');
            cell.className = 'fault-cell';
            
            if (result.type === 'fault') {
                cell.textContent = 'F';
                cell.classList.add('fault');
                cell.title = `Step ${step + 1}: Page Fault`;
            } else {
                cell.textContent = 'H';
                cell.classList.add('hit');
                cell.title = `Step ${step + 1}: Page Hit`;
            }
            
            faultsRow.appendChild(cell);
        }

        tableBody.appendChild(faultsRow);
    }

    /**
     * Update reference string display
     */
    updateReferenceDisplay() {
        const container = document.getElementById('reference-display');
        container.innerHTML = '';

        this.pageSequence.forEach((page, index) => {
            const div = document.createElement('div');
            div.className = 'reference-item';
            div.textContent = page;

            if (index === this.currentStep) {
                div.classList.add('current');
            } else if (index < this.currentStep) {
                div.classList.add('processed');
            }

            container.appendChild(div);
        });
    }

    /**
     * Update execution log
     */
    updateExecutionLog() {
        const logDiv = document.getElementById('actionLog');
        const algoResults = this.results[this.currentAlgorithm];

        if (!algoResults || this.currentStep === 0) {
            logDiv.innerHTML = '';
            return;
        }

        const visibleSteps = 10;
        const startIdx = Math.max(0, this.currentStep - visibleSteps);
        const recentLogs = algoResults.log.slice(startIdx, this.currentStep);

        let html = '';
        for (let i = startIdx; i < this.currentStep; i++) {
            const result = algoResults.history[i];
            const logClass = result.type === 'fault' ? 'fault' : 'hit';
            html += `<div class="log-entry ${logClass}">Step ${i + 1}: ${algoResults.log[i]}</div>`;
        }

        logDiv.innerHTML = html;
        logDiv.scrollTop = logDiv.scrollHeight;
    }

    /**
     * Update statistics table
     */
    updateStatistics() {
        if (!this.simulator) return;

        for (const [algoName, data] of Object.entries(this.results)) {
            const prefix = algoName.toLowerCase();
            
            // Always show final stats from the algorithm
            const stats = data.stats;
            document.getElementById(`${prefix}-faults`).textContent = stats.faults;
            document.getElementById(`${prefix}-hits`).textContent = stats.hits;
            document.getElementById(`${prefix}-hitRatio`).textContent = stats.hitRatio + '%';
            document.getElementById(`${prefix}-faultRatio`).textContent = stats.faultRatio + '%';
        }

        this.updateComparisonChart();
    }

    /**
     * Display final statistics
     */
    displayFinalStats() {
        const algoResults = this.results[this.currentAlgorithm];
        const stats = algoResults.stats;

        document.getElementById('currentPage').textContent = 'COMPLETE';
        document.getElementById('pageFaults').textContent = stats.faults;
        document.getElementById('pageHits').textContent = stats.hits;
        document.getElementById('hitRatio').textContent = stats.hitRatio + '%';
    }

    /**
     * Next step
     */
    nextStep() {
        if (this.currentStep < this.pageSequence.length - 1) {
            this.currentStep++;
            this.updateDisplay();
        }
    }

    /**
     * Previous step
     */
    previousStep() {
        if (this.currentStep > 0) {
            this.currentStep--;
            this.updateDisplay();
        }
    }

    /**
     * Run all steps at once
     */
    runAll() {
        this.currentStep = this.pageSequence.length - 1;
        this.updateDisplay();
    }

    /**
     * Start auto-play
     */
    startAutoPlay() {
        if (this.currentStep >= this.pageSequence.length) {
            this.currentStep = 0;
        }

        this.isPlaying = true;
        document.getElementById('autoPlayButton').disabled = true;
        document.getElementById('pauseButton').disabled = false;

        const autoPlayNext = () => {
            if (this.isPlaying && this.currentStep < this.pageSequence.length - 1) {
                this.nextStep();
                this.autoPlayTimeout = setTimeout(autoPlayNext, this.autoPlaySpeed);
            } else if (this.isPlaying && this.currentStep >= this.pageSequence.length - 1) {
                this.isPlaying = false;
                document.getElementById('autoPlayButton').disabled = false;
                document.getElementById('pauseButton').disabled = true;
            }
        };

        autoPlayNext();
    }

    /**
     * Pause auto-play
     */
    pauseAutoPlay() {
        this.isPlaying = false;
        if (this.autoPlayTimeout) {
            clearTimeout(this.autoPlayTimeout);
        }
        document.getElementById('autoPlayButton').disabled = false;
        document.getElementById('pauseButton').disabled = true;
    }

    /**
     * Reset simulator
     */
    reset() {
        this.pauseAutoPlay();
        this.currentStep = 0;
        this.pageSequence = [];
        this.results = {};
        this.simulator = null;

        document.getElementById('currentPage').textContent = '-';
        document.getElementById('pageFaults').textContent = '0';
        document.getElementById('pageHits').textContent = '0';
        document.getElementById('hitRatio').textContent = '0%';
        document.getElementById('currentStep').textContent = '0';
        
        // Clear table
        document.getElementById('stepsHeader').innerHTML = '<th>Frame</th>';
        document.getElementById('framesTableBody').innerHTML = '';
        
        document.getElementById('actionLog').innerHTML = '';
        document.getElementById('reference-display').innerHTML = '';

        // Reset table
        ['fifo', 'lru', 'opt', 'clock'].forEach(algo => {
            document.getElementById(`${algo}-faults`).textContent = '-';
            document.getElementById(`${algo}-hits`).textContent = '-';
            document.getElementById(`${algo}-hitRatio`).textContent = '-';
            document.getElementById(`${algo}-faultRatio`).textContent = '-';
        });

        // Disable buttons
        document.getElementById('prevButton').disabled = true;
        document.getElementById('nextButton').disabled = true;
        document.getElementById('runAllButton').disabled = true;
        document.getElementById('autoPlayButton').disabled = false;
        document.getElementById('pauseButton').disabled = true;
    }

    /**
     * Update comparison chart
     */
    updateComparisonChart() {
        const ctx = document.getElementById('comparisonChart');
        if (!ctx) return;

        const labels = ['FIFO', 'LRU', 'OPT', 'Clock'];
        const faultData = [];
        const hitData = [];

        labels.forEach(algo => {
            if (this.results[algo]) {
                const stats = this.results[algo].stats;
                faultData.push(parseInt(stats.faults) || 0);
                hitData.push(parseInt(stats.hits) || 0);
            } else {
                faultData.push(0);
                hitData.push(0);
            }
        });

        // Destroy existing chart if it exists
        if (this.chart) {
            this.chart.destroy();
        }

        this.chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Page Faults',
                        data: faultData,
                        backgroundColor: '#e74c3c',
                        borderColor: '#c0392b',
                        borderWidth: 2
                    },
                    {
                        label: 'Page Hits',
                        data: hitData,
                        backgroundColor: '#2ecc71',
                        borderColor: '#27ae60',
                        borderWidth: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            font: {
                                size: 12,
                                weight: 'bold'
                            }
                        }
                    },
                    title: {
                        display: true,
                        text: 'Algorithm Comparison: Page Faults vs Hits',
                        font: {
                            size: 14,
                            weight: 'bold'
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        },
                        title: {
                            display: true,
                            text: 'Count'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Algorithm'
                        }
                    }
                }
            }
        });
    }
}

/**
 * Initialize simulator on page load
 */
document.addEventListener('DOMContentLoaded', () => {
    window.simulatorUI = new SimulatorUI();
});
