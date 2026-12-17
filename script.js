
const chatMessages = document.getElementById("chatMessages");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const clearChat = document.getElementById("clearChat");
const suggestions = document.getElementById("suggestions");

let isSending = false;

// Create chat message
function addMessage(message, sender) {

    const messageDiv = document.createElement("div");

    messageDiv.className =
        sender === "user"
            ? "message user-message"
            : "message bot-message";

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = sender === "user" ? "☺" : "✦";

    const content = document.createElement("div");
    content.className = "message-content";

    const name = document.createElement("span");
    name.className = "sender";
    name.textContent =
        sender === "user" ? "YOU" : "STUDENTASSIST";

    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.textContent = message;

    content.appendChild(name);
    content.appendChild(bubble);

    messageDiv.appendChild(avatar);
    messageDiv.appendChild(content);

    chatMessages.appendChild(messageDiv);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    return messageDiv;
}

// Typing indicator
function showTyping() {

    const typing = document.createElement("div");

    typing.className = "typing";
    typing.id = "typingIndicator";
    typing.textContent = "StudentAssist is thinking...";

    chatMessages.appendChild(typing);

    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function removeTyping() {

    const typing = document.getElementById("typingIndicator");

    if (typing) {
        typing.remove();
    }
}

// Send question to Python backend
async function sendMessage() {

    const message = userInput.value.trim();

    if (!message || isSending) {
        return;
    }

    isSending = true;
    sendBtn.disabled = true;

    addMessage(message, "user");

    userInput.value = "";

    if (suggestions) {
        suggestions.style.display = "none";
    }

    showTyping();

    try {

        const response = await fetch("/api/chat", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                message: message
            })

        });

        const data = await response.json();

        removeTyping();

        if (!response.ok) {
            throw new Error(data.answer || "Something went wrong.");
        }

        addMessage(data.answer, "bot");

        // Show matching FAQ information
        if (data.matched_question) {

            const matchInfo = document.createElement("div");

            matchInfo.className = "match-info";

            matchInfo.textContent =
                "✦ Matched FAQ: " + data.matched_question;

            chatMessages.appendChild(matchInfo);
        }

    } catch (error) {

        removeTyping();

        addMessage(
            "Sorry! I couldn't connect to the chatbot. Please try again.",
            "bot"
        );

        console.error(error);

    } finally {

        isSending = false;
        sendBtn.disabled = false;
        userInput.focus();

    }
}

// Send button
sendBtn.addEventListener("click", sendMessage);

// Enter key
userInput.addEventListener("keydown", (event) => {

    if (event.key === "Enter") {
        sendMessage();
    }

});

// Suggested questions
document.querySelectorAll(".suggestion").forEach(button => {

    button.addEventListener("click", () => {

        userInput.value = button.textContent;

        sendMessage();

    });

});

// Clear chat
clearChat.addEventListener("click", () => {

    chatMessages.innerHTML = `
        <div class="message bot-message">
            <div class="message-avatar">✦</div>

            <div class="message-content">
                <span class="sender">STUDENTASSIST</span>

                <div class="bubble">
                    Hello again! 👋 Welcome to StudentAssist.

                    Ask me about admissions, courses,
                    scholarships, hostel facilities,
                    placements and more!
                </div>
            </div>
        </div>

        <div class="suggestions" id="suggestions">
            <p>YOU CAN ASK ME</p>

            <div class="suggestion-list">
                <button class="suggestion">What courses are available?</button>
                <button class="suggestion">Are scholarships available?</button>
                <button class="suggestion">Tell me about placements</button>
                <button class="suggestion">Is hostel accommodation available?</button>
            </div>
        </div>
    `;

    // Reconnect suggestion buttons
    document.querySelectorAll(".suggestion").forEach(button => {

        button.addEventListener("click", () => {

            userInput.value = button.textContent;
            sendMessage();

        });

    });

    userInput.value = "";
    userInput.focus();

});
