// Import Socket.IO library for real-time collaboration
const socket = io('http://localhost:3000'); // Assumes a WebSocket server is running at localhost:3000

document.addEventListener('DOMContentLoaded', () => {
    const uploadButton = document.getElementById('upload-btn');
    const contractFileInput = document.getElementById('contract-file');
    const analysisResultsSection = document.getElementById('analysis-results');
    const resultsContainer = document.getElementById('results-container');
    const collaborationToolSection = document.getElementById('collaboration-tool');
    const collaborationEditor = document.getElementById('collaboration-editor');
    const collaborationStatus = document.getElementById('collaboration-status');
    const fileStatus = document.getElementById('file-status');
    const uploadedFileName = document.getElementById('uploaded-file-name');
    const errorMessage = document.getElementById('error-message');

    // State management
    const state = {
        contractText: '',
        analysisResults: null,
        collaborators: []
    };

    // Event listener for contract file selection
    contractFileInput.addEventListener('change', async (event) => {
        const file = event.target.files[0];
        
        // Reset error message and button state
        errorMessage.classList.add('hidden');
        errorMessage.textContent = '';
        
        if (file) {
            if (!['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(file.type)) {
                errorMessage.textContent = 'Unsupported file type. Please upload a .pdf, .doc, or .docx file.';
                errorMessage.classList.remove('hidden');
                uploadButton.disabled = true;
                return;
            }

            uploadButton.disabled = false;
            uploadedFileName.textContent = file.name;
            fileStatus.classList.remove('hidden');
        } else {
            uploadButton.disabled = true;
            fileStatus.classList.add('hidden');
        }
    });

    // Event listener for contract upload
    uploadButton.addEventListener('click', async () => {
        const file = contractFileInput.files[0];

        if (!file) {
            alert('Please upload a contract file to analyze.');
            return;
        }

        try {
            const text = await extractTextFromFile(file);
            state.contractText = text;

            // Perform contract analysis
            const analysisResults = analyzeContract(text);
            state.analysisResults = analysisResults;

            // Render results
            displayAnalysisResults(analysisResults);

            analysisResultsSection.classList.remove('hidden');
            collaborationToolSection.classList.remove('hidden');

            // Initialize collaboration tool with the contract text
            socket.emit('join-collaboration', { document: text });
            collaborationEditor.value = text;
            collaborationStatus.textContent = 'Ready for collaboration.';

        } catch (error) {
            console.error('Error analyzing contract:', error);
            errorMessage.textContent = error.message;
            errorMessage.classList.remove('hidden');
        }
    });

    // Function to simulate text extraction from file
    async function extractTextFromFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (event) => {
                // Convert ArrayBuffer to text for simplicity
                const decoder = new TextDecoder('utf-8');
                const textContent = decoder.decode(event.target.result);

                if (!textContent || textContent.trim() === '') {
                    reject(new Error('The uploaded file does not contain readable text. Please upload a valid file.'));
                } else {
                    resolve(textContent);
                }
            };

            reader.onerror = () => {
                reject(new Error('Failed to read file. Please try again.'));
            };

            reader.readAsArrayBuffer(file);
        });
    }

    // Function to analyze the contract text
    function analyzeContract(text) {
        const keywords = ['confidentiality', 'liability', 'termination', 'jurisdiction'];
        const analysis = keywords.map(keyword => {
            const count = (text.toLowerCase().match(new RegExp(keyword, 'g')) || []).length;
            return { keyword, count };
        });

        return {
            summary: 'The contract contains important legal terms.',
            details: analysis
        };
    }

    // Function to display analysis results
    function displayAnalysisResults(results) {
        resultsContainer.innerHTML = '';

        const summary = document.createElement('p');
        summary.textContent = results.summary;
        resultsContainer.appendChild(summary);

        const list = document.createElement('ul');
        results.details.forEach(detail => {
            const item = document.createElement('li');
            item.textContent = `${detail.keyword}: ${detail.count} occurrence(s)`;
            list.appendChild(item);
        });

        resultsContainer.appendChild(list);
    }

    // Real-time collaboration logic
    let localChange = false;

    // Notify server on text change
    collaborationEditor.addEventListener('input', () => {
        localChange = true;
        const updatedText = collaborationEditor.value;
        state.contractText = updatedText;
        collaborationStatus.textContent = 'Changes saved and broadcasting...';
        socket.emit('update-document', { text: updatedText });
    });

    // Listen for updates from other collaborators
    socket.on('update-document', (data) => {
        if (!localChange) {
            collaborationEditor.value = data.text;
            state.contractText = data.text;
            collaborationStatus.textContent = 'New changes received from collaborators.';
        }
        localChange = false;
    });

    // Simulate collaborator joining
    socket.on('collaborator-joined', (data) => {
        state.collaborators.push(data.user);
        collaborationStatus.textContent = `${data.user} has joined the collaboration.`;
        setTimeout(() => {
            collaborationStatus.textContent = 'Ready for collaboration.';
        }, 2000);
    });

    // Notify when a collaborator leaves
    socket.on('collaborator-left', (data) => {
        state.collaborators = state.collaborators.filter(user => user !== data.user);
        collaborationStatus.textContent = `${data.user} has left the collaboration.`;
        setTimeout(() => {
            collaborationStatus.textContent = 'Ready for collaboration.';
        }, 2000);
    });
});

