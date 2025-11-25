<script>
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("chat-form");
  const chatBox = document.getElementById("chat-box");
  const input = document.getElementById("message");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = input.value.trim();
    if (!msg) return;

    // Show user's message
    const userDiv = document.createElement("div");
    userDiv.classList.add("user-msg");
    userDiv.innerHTML = `<strong>You:</strong> ${msg}`;
    chatBox.appendChild(userDiv);
    input.value = "";
    chatBox.scrollTop = chatBox.scrollHeight;

    try {
      const response = await fetch("http://127.0.0.1:5000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ message: msg })
      });

      const data = await response.json();

      // Show bot's reply
      const botDiv = document.createElement("div");
      botDiv.classList.add("bot-msg");
      botDiv.innerHTML = `<strong>Bot:</strong> ${data.reply || data.error}`;
      chatBox.appendChild(botDiv);
      chatBox.scrollTop = chatBox.scrollHeight;

    } catch (error) {
      const errorDiv = document.createElement("div");
      errorDiv.classList.add("bot-msg");
      errorDiv.style.color = "red";
      errorDiv.innerHTML = `<strong>Error: Could not reach server</strong>`;
      chatBox.appendChild(errorDiv);
      chatBox.scrollTop = chatBox.scrollHeight;
      console.error("Frontend fetch error:", error);
    }
  });
});
</script>
