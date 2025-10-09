class RoundRobinScheduler {
    constructor() {
        this.processes = [
            { id: 'P1', class: 'process-1', remaining: 6, totalTime: 6 },
            { id: 'P2', class: 'process-2', remaining: 4, totalTime: 4 },
            { id: 'P3', class: 'process-3', remaining: 8, totalTime: 8 },
            { id: 'P4', class: 'process-4', remaining: 5, totalTime: 5 }
        ];
        
        this.quantum = 2;
        this.currentTime = 0;
        this.currentProcessIndex = 0;
        this.isRunning = false;
        this.animationSpeed = 1;
        this.ganttData = [];
        this.processQueue = [...this.processes];
        
        this.initializeElements();
        this.setupEventListeners();
        this.setupTimeAxis();
        this.resetVisualization();
    }

    initializeElements() {
        this.elements = {
            startBtn: document.getElementById('start-btn'),
            resetBtn: document.getElementById('reset-btn'),
            speedSlider: document.getElementById('speed-slider'),
            currentProcess: document.getElementById('current-process'),
            finalCaption: document.getElementById('final-caption'),
            ganttBars: document.querySelector('.gantt-bars'),
            timeAxis: document.querySelector('.time-axis'),
            processes: {
                P1: document.getElementById('process-p1'),
                P2: document.getElementById('process-p2'),
                P3: document.getElementById('process-p3'),
                P4: document.getElementById('process-p4')
            }
        };
    }

    setupEventListeners() {
        this.elements.startBtn.addEventListener('click', () => this.toggleAnimation());
        this.elements.resetBtn.addEventListener('click', () => this.resetVisualization());
        this.elements.speedSlider.addEventListener('input', (e) => {
            this.animationSpeed = parseFloat(e.target.value);
        });
    }

    setupTimeAxis() {
        this.elements.timeAxis.innerHTML = '';
        const totalTime = this.processes.reduce((sum, p) => sum + p.totalTime, 0);
        
        for (let i = 0; i <= totalTime; i++) {
            const marker = document.createElement('div');
            marker.className = 'time-marker';
            marker.textContent = i;
            this.elements.timeAxis.appendChild(marker);
        }
    }

    toggleAnimation() {
        if (this.isRunning) {
            this.pauseAnimation();
        } else {
            this.startAnimation();
        }
    }

    startAnimation() {
        if (this.allProcessesCompleted()) {
            return;
        }
        
        this.isRunning = true;
        this.elements.startBtn.textContent = 'Pause';
        this.elements.startBtn.style.background = 'rgba(255, 107, 107, 0.2)';
        this.elements.startBtn.style.borderColor = '#ff6b6b';
        this.elements.startBtn.style.color = '#ff6b6b';
        
        this.runScheduler();
    }

    pauseAnimation() {
        this.isRunning = false;
        this.elements.startBtn.textContent = 'Resume';
        this.elements.startBtn.style.background = 'rgba(0, 255, 255, 0.1)';
        this.elements.startBtn.style.borderColor = '#00ffff';
        this.elements.startBtn.style.color = '#00ffff';
    }

    async runScheduler() {
        while (this.isRunning && !this.allProcessesCompleted()) {
            // Find next process that needs CPU time
            const currentProcess = this.getNextProcess();
            
            if (!currentProcess) {
                break; // All processes completed
            }

            // Animate process entering CPU
            await this.animateProcessEnterCPU(currentProcess);
            
            // Execute process for quantum time
            const executionTime = Math.min(this.quantum, currentProcess.remaining);
            await this.executeProcess(currentProcess, executionTime);
            
            // Update process remaining time
            currentProcess.remaining -= executionTime;
            this.currentTime += executionTime;

            // Animate process leaving CPU
            await this.animateProcessLeaveCPU(currentProcess);

            // Add to Gantt chart
            this.addToGanttChart(currentProcess, executionTime);

            // Move to next process (Round Robin)
            this.moveToNextProcess();

            // Short delay between processes
            await this.delay(300 / this.animationSpeed);
        }

        if (this.allProcessesCompleted()) {
            await this.showFinalCaption();
        }
    }

    getNextProcess() {
        // Find next process in round-robin order that still has remaining time
        let attempts = 0;
        while (attempts < this.processes.length) {
            const process = this.processes[this.currentProcessIndex];
            if (process.remaining > 0) {
                return process;
            }
            this.currentProcessIndex = (this.currentProcessIndex + 1) % this.processes.length;
            attempts++;
        }
        return null; // All processes completed
    }

    moveToNextProcess() {
        this.currentProcessIndex = (this.currentProcessIndex + 1) % this.processes.length;
    }

    async animateProcessEnterCPU(process) {
        const processElement = this.elements.processes[process.id];
        const currentProcessDiv = this.elements.currentProcess;
        
        // Highlight the process in queue
        processElement.classList.add('process-entering');
        
        // Show process in CPU
        currentProcessDiv.innerHTML = process.id;
        currentProcessDiv.className = `current-process ${process.class} in-cpu`;
        
        await this.delay(800 / this.animationSpeed);
        
        processElement.classList.remove('process-entering');
    }

    async animateProcessLeaveCPU(process) {
        const processElement = this.elements.processes[process.id];
        const currentProcessDiv = this.elements.currentProcess;
        
        // If process is completed, fade it out from queue
        if (process.remaining <= 0) {
            processElement.style.opacity = '0.3';
            processElement.style.filter = 'grayscale(70%)';
            processElement.style.transform = 'scale(0.8)';
        } else {
            // Process returns to queue
            processElement.classList.add('process-leaving');
            await this.delay(400 / this.animationSpeed);
            processElement.classList.remove('process-leaving');
        }
        
        // Clear CPU
        currentProcessDiv.className = 'current-process';
        currentProcessDiv.innerHTML = '';
        
        await this.delay(400 / this.animationSpeed);
    }

    async executeProcess(process, executionTime) {
        const steps = 4; // Number of animation steps during execution
        const stepDuration = (executionTime * 1000) / (steps * this.animationSpeed);
        
        // Update process info display
        this.updateProcessInfo(process, executionTime);
        
        for (let i = 0; i < steps; i++) {
            if (!this.isRunning) break;
            
            // Pulse animation effect
            const intensity = (i % 2 === 0) ? 1.25 : 1.2;
            this.elements.currentProcess.style.transform = `scale(${intensity})`;
            
            await this.delay(stepDuration);
        }
    }

    updateProcessInfo(process, executionTime) {
        // Could add more detailed process information display here
        const cpuElement = document.querySelector('.cpu-core');
        cpuElement.setAttribute('data-executing', `${process.id} (${executionTime}/${this.quantum} units)`);
    }

    addToGanttChart(process, executionTime) {
        const ganttBar = document.createElement('div');
        ganttBar.className = `gantt-bar ${process.class}`;
        ganttBar.textContent = `${process.id}`;
        
        // Calculate width based on execution time
        const totalTime = this.processes.reduce((sum, p) => sum + p.totalTime, 0);
        const widthPercent = (executionTime / totalTime) * 100;
        ganttBar.style.width = `${widthPercent}%`;
        
        // Position based on current time
        const leftPercent = ((this.currentTime - executionTime) / totalTime) * 100;
        ganttBar.style.marginLeft = `${leftPercent}%`;
        
        this.elements.ganttBars.appendChild(ganttBar);
        
        // Add to gantt data for reference
        this.ganttData.push({
            process: process.id,
            start: this.currentTime - executionTime,
            duration: executionTime,
            end: this.currentTime
        });
    }

    allProcessesCompleted() {
        return this.processes.every(p => p.remaining <= 0);
    }

    async showFinalCaption() {
        this.isRunning = false;
        this.elements.startBtn.textContent = 'Completed';
        this.elements.startBtn.disabled = true;
        this.elements.startBtn.style.opacity = '0.5';
        
        // Show final neon caption
        this.elements.finalCaption.classList.remove('hidden');
        this.elements.finalCaption.classList.add('show');
        
        // Add completion effects
        await this.delay(500);
        this.addCompletionEffects();
    }

    addCompletionEffects() {
        // Add sparkle effects or other completion animations
        document.body.style.background = `
            linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #16213e 100%),
            radial-gradient(circle at 20% 50%, rgba(255, 0, 255, 0.1) 0%, transparent 50%),
            radial-gradient(circle at 80% 50%, rgba(0, 255, 255, 0.1) 0%, transparent 50%)
        `;
        
        // Enhance glow effects
        const glowElements = document.querySelectorAll('.glow-text');
        glowElements.forEach(el => {
            el.style.animation = 'pulse-glow 1s infinite alternate';
        });
    }

    resetVisualization() {
        this.isRunning = false;
        this.currentTime = 0;
        this.currentProcessIndex = 0;
        this.ganttData = [];
        
        // Reset processes
        this.processes.forEach(p => {
            p.remaining = p.totalTime;
        });
        
        // Reset UI elements
        this.elements.startBtn.textContent = 'Start Animation';
        this.elements.startBtn.disabled = false;
        this.elements.startBtn.style.opacity = '1';
        this.elements.startBtn.style.background = 'rgba(0, 255, 255, 0.1)';
        this.elements.startBtn.style.borderColor = '#00ffff';
        this.elements.startBtn.style.color = '#00ffff';
        
        this.elements.currentProcess.className = 'current-process';
        this.elements.currentProcess.innerHTML = '';
        
        this.elements.finalCaption.classList.add('hidden');
        this.elements.finalCaption.classList.remove('show');
        
        // Reset process elements
        Object.values(this.elements.processes).forEach(el => {
            el.style.opacity = '1';
            el.style.filter = 'none';
            el.style.transform = 'scale(1)';
            el.className = el.className.replace(/process-entering|process-leaving/g, '').trim();
        });
        
        // Clear Gantt chart
        this.elements.ganttBars.innerHTML = '';
        
        // Reset background
        document.body.style.background = 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #16213e 100%)';
        
        // Clear CPU info
        const cpuElement = document.querySelector('.cpu-core');
        cpuElement.removeAttribute('data-executing');
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Utility method to get process statistics
    getProcessStats() {
        const stats = {
            totalTime: this.currentTime,
            averageWaitTime: 0,
            averageTurnaroundTime: 0,
            processDetails: []
        };
        
        this.processes.forEach(process => {
            const processExecutions = this.ganttData.filter(g => g.process === process.id);
            const completionTime = Math.max(...processExecutions.map(g => g.end));
            const turnaroundTime = completionTime;
            const waitingTime = turnaroundTime - process.totalTime;
            
            stats.processDetails.push({
                id: process.id,
                totalTime: process.totalTime,
                completionTime,
                turnaroundTime,
                waitingTime
            });
        });
        
        stats.averageTurnaroundTime = stats.processDetails.reduce((sum, p) => sum + p.turnaroundTime, 0) / stats.processDetails.length;
        stats.averageWaitTime = stats.processDetails.reduce((sum, p) => sum + p.waitingTime, 0) / stats.processDetails.length;
        
        return stats;
    }
}

// Initialize the scheduler when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const scheduler = new RoundRobinScheduler();
    
    // Make scheduler available globally for debugging
    window.scheduler = scheduler;
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
            e.preventDefault();
            scheduler.toggleAnimation();
        } else if (e.code === 'KeyR') {
            e.preventDefault();
            scheduler.resetVisualization();
        }
    });
    
    // Add some interactive features
    const processes = document.querySelectorAll('.process');
    processes.forEach(process => {
        process.addEventListener('click', () => {
            if (!scheduler.isRunning) {
                // Show process details on click when not running
                const processId = process.textContent;
                const processData = scheduler.processes.find(p => p.id === processId);
                if (processData) {
                    showProcessTooltip(process, processData);
                }
            }
        });
    });
});

// Helper function to show process tooltip
function showProcessTooltip(element, processData) {
    // Remove existing tooltips
    document.querySelectorAll('.process-tooltip').forEach(t => t.remove());
    
    const tooltip = document.createElement('div');
    tooltip.className = 'process-tooltip';
    tooltip.innerHTML = `
        <strong>${processData.id}</strong><br>
        Total Time: ${processData.totalTime} units<br>
        Remaining: ${processData.remaining} units
    `;
    
    // Position tooltip
    const rect = element.getBoundingClientRect();
    tooltip.style.position = 'absolute';
    tooltip.style.left = `${rect.right + 10}px`;
    tooltip.style.top = `${rect.top}px`;
    tooltip.style.background = 'rgba(0, 0, 0, 0.8)';
    tooltip.style.color = '#00ffff';
    tooltip.style.padding = '8px';
    tooltip.style.borderRadius = '5px';
    tooltip.style.fontSize = '0.9rem';
    tooltip.style.zIndex = '1000';
    tooltip.style.border = '1px solid #00ffff';
    tooltip.style.backdropFilter = 'blur(5px)';
    
    document.body.appendChild(tooltip);
    
    // Remove tooltip after 3 seconds
    setTimeout(() => {
        tooltip.remove();
    }, 3000);
}