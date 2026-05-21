/**
 * Page Replacement Algorithms Implementation
 * Includes: FIFO, LRU, OPT, Clock
 */

class PageReplacementAlgorithm {
    constructor(numFrames) {
        this.numFrames = numFrames;
        this.reset();
    }

    reset() {
        this.frames = [];
        this.pageFaults = 0;
        this.pageHits = 0;
        this.history = [];
        this.log = [];
    }

    processReference(pageNumber, futureReferences = []) {
        throw new Error("processReference must be implemented by subclass");
    }

    getFrames() {
        return [...this.frames];
    }

    getStats() {
        const total = this.pageFaults + this.pageHits;
        return {
            faults: this.pageFaults,
            hits: this.pageHits,
            hitRatio: total > 0 ? ((this.pageHits / total) * 100).toFixed(2) : 0,
            faultRatio: total > 0 ? ((this.pageFaults / total) * 100).toFixed(2) : 0
        };
    }

    getLog() {
        return this.log;
    }
}

/**
 * FIFO (First In First Out) Algorithm
 * Replaces the oldest page in memory
 */
class FIFOAlgorithm extends PageReplacementAlgorithm {
    reset() {
        super.reset();
        this.queue = [];
    }

    processReference(pageNumber, futureReferences = []) {
        const result = {
            pageNumber,
            type: 'hit',
            replacedPage: null,
            frames: [],
            message: ''
        };

        if (this.frames.includes(pageNumber)) {
            this.pageHits++;
            result.message = `Page ${pageNumber} is already in memory (HIT)`;
            result.type = 'hit';
        } else {
            // Page not in frames
            if (this.frames.length < this.numFrames) {
                // Frame is available - NOT a fault, just loading into empty frame
                this.pageHits++;
                this.frames.push(pageNumber);
                this.queue.push(pageNumber);
                result.message = `Page ${pageNumber} loaded into empty frame (HIT)`;
                result.type = 'hit';
            } else {
                // All frames full - this is a real fault requiring replacement
                this.pageFaults++;
                result.type = 'fault';
                const replacedPage = this.queue.shift();
                const idx = this.frames.indexOf(replacedPage);
                this.frames[idx] = pageNumber;
                this.queue.push(pageNumber);
                result.replacedPage = replacedPage;
                result.message = `Page ${replacedPage} replaced with page ${pageNumber} (FAULT)`;
            }
        }

        result.frames = this.getFrames();
        this.log.push(result.message);
        this.history.push({ ...result });
        return result;
    }
}

/**
 * LRU (Least Recently Used) Algorithm
 * Replaces the page that hasn't been used for the longest time
 * Uses backward search: finds which page was used furthest back in the sequence
 */
class LRUAlgorithm extends PageReplacementAlgorithm {
    reset() {
        super.reset();
        this.sequence = [];
        this.currentIndex = 0;
    }

    setSequence(sequence) {
        this.sequence = sequence;
    }

    processReference(pageNumber, futureReferences = [], currentIndex = 0) {
        this.currentIndex = currentIndex;
        
        const result = {
            pageNumber,
            type: 'hit',
            replacedPage: null,
            frames: [],
            message: ''
        };

        if (this.frames.includes(pageNumber)) {
            this.pageHits++;
            result.message = `Page ${pageNumber} is in memory (HIT)`;
            result.type = 'hit';
        } else {
            // Page not in frames
            if (this.frames.length < this.numFrames) {
                // Frame is available - NOT a fault, just loading into empty frame
                this.pageHits++;
                this.frames.push(pageNumber);
                result.message = `Page ${pageNumber} loaded into empty frame (HIT)`;
                result.type = 'hit';
            } else {
                // All frames full - this is a real fault requiring replacement
                this.pageFaults++;
                result.type = 'fault';

                // Find the page in memory that was used furthest back in the sequence
                let lruPage = this.frames[0];
                let farthestIndex = this.findMostRecentUse(lruPage, currentIndex);

                for (let i = 1; i < this.frames.length; i++) {
                    const page = this.frames[i];
                    const lastUsedIndex = this.findMostRecentUse(page, currentIndex);
                    
                    // Replace the page whose most recent use is furthest back
                    if (lastUsedIndex < farthestIndex) {
                        farthestIndex = lastUsedIndex;
                        lruPage = page;
                    }
                }

                const idx = this.frames.indexOf(lruPage);
                this.frames[idx] = pageNumber;  // Replace at same position, don't move to end
                result.replacedPage = lruPage;
                result.message = `LRU: Page ${lruPage} (used furthest back at step ${farthestIndex + 1}) replaced with page ${pageNumber} (FAULT)`;
            }
        }

        result.frames = this.getFrames();
        this.log.push(result.message);
        this.history.push({ ...result });
        return result;
    }

    /**
     * Find the most recent (highest index) occurrence of a page before currentIndex
     * Returns the index, or -1 if page not found before current index
     */
    findMostRecentUse(page, beforeIndex) {
        // Search backward from beforeIndex - 1 to find the most recent use
        for (let i = beforeIndex - 1; i >= 0; i--) {
            if (this.sequence[i] === page) {
                return i;
            }
        }
        return -1; // Never used before
    }
}

/**
 * OPT (Optimal) Algorithm
 * Replaces the page that will not be used for the longest time in the future
 */
class OPTAlgorithm extends PageReplacementAlgorithm {
    processReference(pageNumber, futureReferences = []) {
        const result = {
            pageNumber,
            type: 'hit',
            replacedPage: null,
            frames: [],
            message: ''
        };

        if (this.frames.includes(pageNumber)) {
            this.pageHits++;
            result.message = `Page ${pageNumber} is in memory (HIT)`;
            result.type = 'hit';
        } else {
            // Page not in frames
            if (this.frames.length < this.numFrames) {
                // Frame is available - NOT a fault
                this.pageHits++;
                this.frames.push(pageNumber);
                result.message = `Page ${pageNumber} loaded into empty frame (HIT)`;
                result.type = 'hit';
            } else {
                // All frames full - this is a real fault requiring replacement
                this.pageFaults++;
                result.type = 'fault';

                // Find the page that will be used furthest in the future
                let pageToReplace = this.frames[0];
                let maxDistance = -1;

                for (let i = 0; i < this.frames.length; i++) {
                    const frame = this.frames[i];
                    let distance = futureReferences.indexOf(frame);
                    
                    // If page not in future references, it should be replaced first
                    if (distance === -1) {
                        pageToReplace = frame;
                        break;
                    }
                    
                    // Otherwise, keep track of the page furthest in the future
                    if (distance > maxDistance) {
                        maxDistance = distance;
                        pageToReplace = frame;
                    }
                }

                const idx = this.frames.indexOf(pageToReplace);
                this.frames[idx] = pageNumber;
                result.replacedPage = pageToReplace;
                result.message = `Optimal: Page ${pageToReplace} (furthest in future) replaced with page ${pageNumber} (FAULT)`;
            }
        }

        result.frames = this.getFrames();
        this.log.push(result.message);
        this.history.push({ ...result });
        return result;
    }
}

/**
 * Clock Algorithm (Second Chance Algorithm)
 * Uses a circular queue with reference bits for better practical performance
 */
class ClockAlgorithm extends PageReplacementAlgorithm {
    reset() {
        super.reset();
        this.referenceBits = {}; // Maps page number to reference bit (0 or 1)
        this.clockPointer = 0;
        this.stepCount = 0; // For starring pattern
    }

    processReference(pageNumber, futureReferences = []) {
        this.stepCount++;
        
        const result = {
            pageNumber,
            type: 'hit',
            replacedPage: null,
            frames: [],
            message: ''
        };

        const pageIndex = this.frames.indexOf(pageNumber);

        if (pageIndex !== -1) {
            // Page is in memory - set its reference bit
            this.pageHits++;
            
            // Check if all other frames are starred
            const allOthersStarred = this.frames.every((page, idx) => {
                if (idx === pageIndex) return true; // Skip the current page
                return this.referenceBits[page] === 1;
            });
            
            if (allOthersStarred && this.frames.length > 1) {
                // Clear all other pages' reference bits
                this.frames.forEach((page, idx) => {
                    if (idx !== pageIndex) {
                        this.referenceBits[page] = 0;
                    }
                });
            }
            
            // Set this page's reference bit
            this.referenceBits[pageNumber] = 1;
            result.message = `Page ${pageNumber} is in memory (HIT) - reference bit set to 1`;
            result.type = 'hit';
        } else {
            // Page not in memory
            if (this.frames.length < this.numFrames) {
                // Frame is available - NOT a fault
                this.pageHits++;
                this.frames.push(pageNumber);
                this.referenceBits[pageNumber] = 1; // New page gets reference bit 1
                result.message = `Page ${pageNumber} loaded into empty frame (HIT) - reference bit set to 1`;
                result.type = 'hit';
            } else {
                // All frames full - check if we need to scan for replacement
                
                // Check if all frames are starred (all bits = 1)
                const allStarred = this.frames.every(page => this.referenceBits[page] === 1);
                
                if (allStarred) {
                    // Insert intermediate entry showing all bits cleared
                    const clearResult = {
                        pageNumber: pageNumber,
                        type: 'hit',
                        replacedPage: null,
                        frames: this.getFramesWithPattern(3), // Show current starred state with pattern
                        referenceBits: { ...this.referenceBits },
                        message: `Clock: All reference bits cleared (scan phase)`
                    };
                    this.history.push(clearResult);
                    
                    // Now clear all bits
                    this.frames.forEach(page => {
                        this.referenceBits[page] = 0;
                    });
                }

                // Now do the replacement - this is a real fault requiring replacement
                this.pageFaults++;
                result.type = 'fault';

                // Clock algorithm: Go through frames in circular order
                // Find first frame with bit = 0 and replace it
                let replacedPage = null;
                let foundToReplace = false;

                while (!foundToReplace) {
                    const currentPage = this.frames[this.clockPointer];
                    
                    if (this.referenceBits[currentPage] === 0) {
                        // Found a page with reference bit 0 - replace it
                        replacedPage = currentPage;
                        foundToReplace = true;
                        this.frames[this.clockPointer] = pageNumber;
                        this.referenceBits[pageNumber] = 1; // New page gets reference bit 1
                        delete this.referenceBits[replacedPage];
                    } else {
                        // This shouldn't happen if we cleared all bits, but safety check
                        this.referenceBits[currentPage] = 0;
                        this.clockPointer = (this.clockPointer + 1) % this.frames.length;
                    }
                }

                this.clockPointer = (this.clockPointer + 1) % this.frames.length;
                result.replacedPage = replacedPage;
                result.message = `Clock: Page ${replacedPage} replaced with page ${pageNumber} at F${this.frames.indexOf(pageNumber)} (FAULT)`;
            }
        }

        // Apply starring pattern for display based on step count
        // Pattern repeats every 3 steps: F0 only | F0,F1 | F0,F1,F2
        const patternPosition = ((this.stepCount - 1) % 3) + 1;
        result.frames = this.getFramesWithPattern(patternPosition);
        result.referenceBits = { ...this.referenceBits };
        this.log.push(result.message);
        this.history.push({ ...result });
        return result;
    }

    /**
     * Get frames array where pages following the pattern are shown as "page*"
     * patternPosition: 1 = star F0 only, 2 = star F0,F1, 3 = star F0,F1,F2
     */
    getFramesWithPattern(patternPosition) {
        return this.frames.map((page, frameIdx) => {
            if (frameIdx < patternPosition) {
                return page + '*';
            }
            return String(page);
        });
    }

    /**
     * Override getFrames to return plain frame numbers
     */
    getFrames() {
        return [...this.frames];
    }
}

/**
 * Simulator class that runs all algorithms
 */
class PageReplacementSimulator {
    constructor(pageSequence, numFrames) {
        this.pageSequence = pageSequence;
        this.numFrames = numFrames;
        this.algorithms = {
            'FIFO': new FIFOAlgorithm(numFrames),
            'LRU': new LRUAlgorithm(numFrames),
            'OPT': new OPTAlgorithm(numFrames),
            'Clock': new ClockAlgorithm(numFrames)
        };
    }

    runAllAlgorithms() {
        const results = {};

        for (const [name, algo] of Object.entries(this.algorithms)) {
            algo.reset();
            results[name] = this.runSingleAlgorithm(algo);
        }

        return results;
    }

    runSingleAlgorithm(algorithm) {
        const results = [];
        const futureReferences = [...this.pageSequence];

        // For LRU, pass the sequence so it can look backward
        if (algorithm instanceof LRUAlgorithm) {
            algorithm.setSequence(this.pageSequence);
        }

        for (let i = 0; i < this.pageSequence.length; i++) {
            const currentPage = this.pageSequence[i];
            const remainingReferences = futureReferences.slice(i + 1);
            
            // Pass current index to LRU algorithm
            const result = algorithm.processReference(currentPage, remainingReferences, i);
            results.push(result);
        }

        return {
            history: results,
            stats: algorithm.getStats(),
            log: algorithm.getLog()
        };
    }

    getAlgorithm(name) {
        return this.algorithms[name];
    }
}
