// Chat Bot Functionality
document.addEventListener('DOMContentLoaded', function() {
  // API config for chat bot (proxied via nginx /api/chat, which injects X-API-Key from .env)
  const API_URL = "/api/chat";
  const API_HEADERS = {
    "Content-Type": "application/json"
  };
  const AGENT_ID = "b6d8d9c9-dca1-4208-be00-d72a75fdc170";
  const SPECIAL_CHECKIN_LINK = "https://checkin.s4h.edu.vn/register";
  
  // Conversation history with initial welcome message
  let conversationHistory = [
    {
      role: "assistant",
      content: "**Xin chào!** T&A Lab có thể giúp gì cho bạn?"
    }
  ];

  // Add chat bot HTML to the page
  const chatBotHTML = `
    <div class="chat-bot-container">
      <div class="chat-bot-button" role="button" tabindex="0" aria-label="Mở/đóng hộp chat">
        <i class="lni lni-comments"></i>
      </div>
      <div class="chat-bot-window">
        <div class="chat-bot-header">
          <h4><strong>CHAT VỚI T&A LAB</strong></h4>
          <div class="chat-bot-close" role="button" tabindex="0" aria-label="Đóng hộp chat">×</div>
        </div>
        <div class="chat-bot-messages">
          <div class="chat-message bot-message"></div>
        </div>
        <div class="chat-bot-input">
          <input type="text" placeholder="Nhập tin nhắn của bạn..." />
          <button type="button" aria-label="Gửi tin nhắn">
            <i class="lni lni-arrow-right"></i>
          </button>
        </div>
      </div>
    </div>
  `;
  
  // Append the chat bot HTML to the body
  document.body.insertAdjacentHTML('beforeend', chatBotHTML);
  
  // Get DOM elements
  const chatBotButton = document.querySelector('.chat-bot-button');
  const chatBotWindow = document.querySelector('.chat-bot-window');
  const chatBotClose = document.querySelector('.chat-bot-close');
  const chatBotMessages = document.querySelector('.chat-bot-messages');
  const chatBotInput = document.querySelector('.chat-bot-input input');
  const chatBotSendButton = document.querySelector('.chat-bot-input button');
  
  // Initial bot message animation delay
  setTimeout(() => {
    const initialMessage = chatBotMessages.querySelector('.bot-message');
    initialMessage.style.opacity = '1';
    
    // Add the welcome message with typing animation
    const welcomeMessage = "**Xin chào!** T&A Lab có thể giúp gì cho bạn?";
    const fragment = buildMessageFragment(welcomeMessage);
    const steps = [];
    buildTypingPlan(fragment, initialMessage, steps);
    
    // Start typing the welcome message
    typeMessage(initialMessage, steps, 0);
  }, 500);
  
  // Toggle chat window with smooth animation
  function toggleChatWindow() {
    chatBotWindow.classList.toggle('active');
    if (chatBotWindow.classList.contains('active')) {
      chatBotInput.focus();
      
      // Update icon to show active state
      setTimeout(() => {
        chatBotButton.querySelector('i').className = chatBotWindow.classList.contains('active') 
          ? 'lni lni-close' 
          : 'lni lni-comments';
      }, 100);
    } else {
      // Change back icon when closing
      setTimeout(() => {
        chatBotButton.querySelector('i').className = 'lni lni-comments';
      }, 300);
    }
  }
  
  function closeChatWindow(e) {
    if (e) e.stopPropagation();
    chatBotWindow.classList.remove('active');
    
    // Change back icon when closing
    setTimeout(() => {
      chatBotButton.querySelector('i').className = 'lni lni-comments';
    }, 300);
  }
  
  function handleActivationKey(callback) {
    return (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        callback(e);
      }
    };
  }
  
  chatBotButton.addEventListener('click', toggleChatWindow);
  chatBotButton.addEventListener('keydown', handleActivationKey(toggleChatWindow));
  
  // Close chat window with smooth animation
  chatBotClose.addEventListener('click', closeChatWindow);
  chatBotClose.addEventListener('keydown', handleActivationKey(closeChatWindow));
  
  // Create typing indicator element
  function showTypingIndicator() {
    const typingIndicator = document.createElement('div');
    typingIndicator.classList.add('typing-indicator');
    const typingBubble = document.createElement('div');
    typingBubble.classList.add('typing-bubble');
    for (let i = 0; i < 3; i++) {
      typingBubble.appendChild(document.createElement('span'));
    }
    typingIndicator.appendChild(typingBubble);
    chatBotMessages.appendChild(typingIndicator);
    chatBotMessages.scrollTop = chatBotMessages.scrollHeight;
    return typingIndicator;
  }
  
  // Remove typing indicator
  function hideTypingIndicator(indicator) {
    if (indicator && indicator.parentNode) {
      indicator.parentNode.removeChild(indicator);
    }
  }
  
  // Send message function with enhanced animations
  function sendMessage() {
    const message = chatBotInput.value.trim();
    if (message === '') return;
    
    // Add user message with animation
    addMessage(message, 'user');
    chatBotInput.value = '';
    chatBotInput.focus();
    
    // Add user message to conversation history
    conversationHistory.push({
      role: "user",
      content: message
    });
    
    // Show typing indicator before bot responds
    const typingIndicator = showTypingIndicator();
    
    // Call API for bot response
    getBotResponse()
      .then(botResponse => {
        // Hide typing indicator
        hideTypingIndicator(typingIndicator);
        
        // Add bot response to UI with animation
        setTimeout(() => {
          addMessage(botResponse, 'bot');
        }, 300);
        
        // Add bot response to conversation history
        conversationHistory.push({
          role: "assistant",
          content: botResponse
        });
      })
      .catch(error => {
        console.error('Error getting bot response:', error);
        hideTypingIndicator(typingIndicator);
        
        // Show error message
        setTimeout(() => {
          addMessage("⚠️ **Xin lỗi, có lỗi xảy ra.** Vui lòng thử lại sau.", 'bot');
        }, 300);
      });
  }
  
  // Find the most recent user message (compatible with older browsers without Array.prototype.findLast)
  function getLastUserMessage(history) {
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i] && history[i].role === 'user') {
        return history[i].content || '';
      }
    }
    return '';
  }

  // Get a response from the API
  async function getBotResponse() {
    try {
      const payload = {
        agent_id: AGENT_ID,
        message: conversationHistory
      };
      
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: API_HEADERS,
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }
      
      const data = await response.json();
      
      // Extract response from API
      if (data && data.success && Array.isArray(data.message) && data.message.length > 0 &&
          data.message[0] && data.message[0].role === 'assistant' &&
          typeof data.message[0].content === 'string') {
        return data.message[0].content;
      } else {
        // Fallback if API response format is unexpected
        return getFallbackResponse(getLastUserMessage(conversationHistory));
      }
    } catch (error) {
      console.error('API Error:', error);
      // Use fallback responses if API fails
      return getFallbackResponse(getLastUserMessage(conversationHistory));
    }
  }
  
  // Function to handle network errors and maintain conversation
  function handleNetworkError() {
    // Check if the user is online
    if (!navigator.onLine) {
      addMessage("❌ **Bạn đang offline.** Vui lòng kiểm tra kết nối mạng của bạn và thử lại.", 'bot');
      return;
    }
    
    // Add a network error message
    addMessage("⚠️ **Đang gặp khó khăn khi kết nối với máy chủ.** Đang sử dụng phản hồi tự động.", 'bot');
    
    // We'll continue with fallback responses
    console.log("Using fallback responses due to network issues");
  }
  
  // Fallback responses if API fails
  function getFallbackResponse(message) {
    message = message.toLowerCase();
    
    if (message.includes('xin chào') || message.includes('chào') || message.includes('hello') || message.includes('hi')) {
      return "👋 **Xin chào!** Rất vui được gặp bạn. Tôi có thể giúp gì cho bạn hôm nay?";
    }
    else if (message.includes('tạm biệt') || message.includes('bye')) {
      return "👋 **Tạm biệt!** Chúc bạn một ngày tốt lành. Hẹn gặp lại!";
    }
    else if (message.includes('là gì') || message.includes('là ai') || message.includes('giới thiệu')) {
      return "🔍 **T&A Lab** là một tổ chức nghiên cứu và phát triển công nghệ, chúng tôi tập trung vào các giải pháp sáng tạo và đổi mới.\n\nBạn muốn tìm hiểu thêm về chúng tôi?";
    }
    else {
      const generalResponses = [
        "🙏 **Cảm ơn bạn đã liên hệ**. Chúng tôi sẽ phản hồi lại sớm nhất có thể!",
        "🤔 **Đây là một câu hỏi thú vị!** Vui lòng đợi trong giây lát.",
        "✅ **Tôi hiểu rồi**. Đang xử lý yêu cầu của bạn.",
        "👨‍💻 **T&A Lab cảm ơn bạn đã quan tâm**. Chúng tôi sẽ ghi nhận và phản hồi lại sớm!"
      ];
      return generalResponses[Math.floor(Math.random() * generalResponses.length)];
    }
  }
  
  // Add a message to the chat with animation effect
  function addMessage(message, sender) {
    const messageElement = document.createElement('div');
    messageElement.classList.add('chat-message');
    messageElement.classList.add(sender + '-message');
    
    const fragment = buildMessageFragment(message);
    
    // For user messages, show immediately
    if (sender === 'user') {
      messageElement.appendChild(fragment);
      chatBotMessages.appendChild(messageElement);
      
      // Force reflow for animation to work properly
      void messageElement.offsetWidth;
      
      // Scroll to bottom smoothly before animation starts
      chatBotMessages.scrollTop = chatBotMessages.scrollHeight;
      
      // Add animation after a tiny delay to ensure DOM is updated
      setTimeout(() => {
        messageElement.style.opacity = '1';
      }, 10);
    } 
    // For bot messages, show typing effect
    else {
      const steps = [];
      buildTypingPlan(fragment, messageElement, steps);
      chatBotMessages.appendChild(messageElement);
      
      // Force reflow and make element visible for typing effect
      void messageElement.offsetWidth;
      messageElement.style.opacity = '1';
      
      // Scroll to bottom
      chatBotMessages.scrollTop = chatBotMessages.scrollHeight;
      
      // Start typing effect
      typeMessage(messageElement, steps, 0);
    }
  }
  
  // Build a linear plan of safe DOM insertions and Text node typing steps
  function buildTypingPlan(sourceNode, targetParent, steps) {
    Array.from(sourceNode.childNodes).forEach(child => {
      if (child.nodeType === Node.TEXT_NODE) {
        if (child.data.length > 0) {
          steps.push({ type: 'text', parent: targetParent, text: child.data });
        }
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        if (child.tagName === 'BR') {
          steps.push({ type: 'element', parent: targetParent, node: document.createElement('br') });
        } else {
          const clone = child.cloneNode(false);
          steps.push({ type: 'element', parent: targetParent, node: clone });
          buildTypingPlan(child, clone, steps);
        }
      }
    });
  }
  
  // Type message character by character using Text nodes (no innerHTML mutation)
  function typeMessage(element, steps, index) {
    if (index >= steps.length) {
      // Add class when typing is done to remove the cursor
      element.classList.add('typing-done');
      return;
    }
    
    const step = steps[index];
    
    if (step.type === 'element') {
      step.parent.appendChild(step.node);
      chatBotMessages.scrollTop = chatBotMessages.scrollHeight;
      setTimeout(() => typeMessage(element, steps, index + 1), 0);
    } else if (step.type === 'text') {
      const textNode = document.createTextNode('');
      step.parent.appendChild(textNode);
      const chars = Array.from(step.text);
      let charIndex = 0;
      
      function typeChar() {
        if (charIndex < chars.length) {
          textNode.data += chars[charIndex];
          charIndex++;
          
          // Scroll to bottom as we type
          chatBotMessages.scrollTop = chatBotMessages.scrollHeight;
          
          // Randomize typing speed slightly for natural effect
          const delay = Math.floor(Math.random() * 20) + 15;
          setTimeout(typeChar, delay);
        } else {
          // Move to next step when done with this text node
          setTimeout(() => typeMessage(element, steps, index + 1), 20);
        }
      }
      
      typeChar();
    }
  }
  
  // Strip trailing sentence punctuation from URLs while preserving balanced parentheses
  function splitTrailingPunctuation(rawUrl) {
    let url = rawUrl;
    let trailing = '';
    while (url.length > 0) {
      const lastChar = url.charAt(url.length - 1);
      if ('.,!?;:\'"]}'.indexOf(lastChar) !== -1) {
        trailing = lastChar + trailing;
        url = url.slice(0, -1);
      } else if (lastChar === ')') {
        const openCount = (url.match(/\(/g) || []).length;
        const closeCount = (url.match(/\)/g) || []).length;
        if (closeCount > openCount) {
          trailing = lastChar + trailing;
          url = url.slice(0, -1);
        } else {
          break;
        }
      } else {
        break;
      }
    }
    return { url, trailing };
  }
  
  // Build a validated anchor element (http/https only), falling back to plain text
  function appendSafeLink(parent, rawUrl) {
    const { url, trailing } = splitTrailingPunctuation(rawUrl);
    let parsed = null;
    try {
      parsed = new URL(url);
    } catch (e) {
      parsed = null;
    }
    
    if (!parsed || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')) {
      parent.appendChild(document.createTextNode(rawUrl));
      return;
    }
    
    const link = document.createElement('a');
    link.className = 'chat-link';
    if (url === SPECIAL_CHECKIN_LINK || parsed.href === SPECIAL_CHECKIN_LINK) {
      link.href = SPECIAL_CHECKIN_LINK;
      link.textContent = SPECIAL_CHECKIN_LINK;
    } else {
      link.href = parsed.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = url;
    }
    parent.appendChild(link);
    
    if (trailing) {
      parent.appendChild(document.createTextNode(trailing));
    }
  }
  
  // Tokenize inline Markdown subset (**bold**, *italic*, http/https URLs) safely into DOM nodes
  function appendInlineNodes(parent, text) {
    const inlinePattern = /https?:\/\/[^\s<>"'`]+|\*\*([\s\S]+?)\*\*|\*([^\s*](?:[^*]*[^\s*])?)\*/g;
    let lastIndex = 0;
    let match;
    
    while ((match = inlinePattern.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parent.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      
      if (match[1] !== undefined) {
        const strong = document.createElement('strong');
        appendInlineNodes(strong, match[1]);
        parent.appendChild(strong);
      } else if (match[2] !== undefined) {
        const em = document.createElement('em');
        appendInlineNodes(em, match[2]);
        parent.appendChild(em);
      } else {
        appendSafeLink(parent, match[0]);
      }
      
      lastIndex = inlinePattern.lastIndex;
    }
    
    if (lastIndex < text.length) {
      parent.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
  }
  
  // Build safe DocumentFragment from a Markdown-subset string
  function buildMessageFragment(rawText) {
    const fragment = document.createDocumentFragment();
    if (rawText === null || rawText === undefined) return fragment;
    
    const normalized = String(rawText).replace(/\r\n?/g, '\n');
    const lines = normalized.split('\n');
    
    lines.forEach((line, index) => {
      const bulletMatch = line.match(/^\s*- (.*)$/);
      if (bulletMatch) {
        const bulletDiv = document.createElement('div');
        bulletDiv.className = 'chat-bullet';
        bulletDiv.appendChild(document.createTextNode('• '));
        appendInlineNodes(bulletDiv, bulletMatch[1]);
        fragment.appendChild(bulletDiv);
      } else {
        appendInlineNodes(fragment, line);
        if (index < lines.length - 1) {
          fragment.appendChild(document.createElement('br'));
        }
      }
    });
    
    return fragment;
  }
  
  // Send message on button click with ripple effect
  chatBotSendButton.addEventListener('click', (e) => {
    sendMessage();
    
    // Add ripple effect
    const button = e.currentTarget;
    const ripple = document.createElement('span');
    const rect = button.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;
    
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    ripple.classList.add('ripple');
    
    button.appendChild(ripple);
    
    setTimeout(() => {
      ripple.remove();
    }, 600);
  });
  
  // Send message on Enter key press
  chatBotInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  });
  
  // Enable/disable send button based on input with smooth transitions
  chatBotInput.addEventListener('input', () => {
    const isEmpty = chatBotInput.value.trim() === '';
    chatBotSendButton.disabled = isEmpty;
    chatBotSendButton.style.opacity = isEmpty ? '0.5' : '1';
    chatBotSendButton.style.transform = isEmpty ? 'scale(0.95)' : 'scale(1)';
  });
  
  // Initialize: disable button if input is empty with visual feedback
  chatBotSendButton.disabled = true;
  chatBotSendButton.style.opacity = '0.5';
  chatBotSendButton.style.transform = 'scale(0.95)';
  
  // Prevent clicks inside the chat window from bubbling to the document
  chatBotWindow.addEventListener('click', function(e) {
    e.stopPropagation();
  });

  // Add ripple style dynamically
  const style = document.createElement('style');
  style.textContent = `
    .ripple {
      position: absolute;
      background: rgba(255, 255, 255, 0.4);
      border-radius: 50%;
      transform: scale(0);
      animation: ripple 0.6s linear;
      pointer-events: none;
    }
    
    @keyframes ripple {
      to {
        transform: scale(4);
        opacity: 0;
      }
    }
  `;
  document.head.appendChild(style);
});
