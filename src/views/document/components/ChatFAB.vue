<template>
  <!-- 浮动按钮 -->
  <v-btn
    v-show="!open"
    icon="mdi-robot-outline"
    color="primary"
    size="large"
    elevation="6"
    class="chat-fab"
    @click="open = true"
  />

  <!-- 抽屉 -->
  <v-navigation-drawer
    v-model="open"
    location="right"
    temporary
    width="400"
    class="chat-drawer"
  >
    <div class="d-flex flex-column" style="height: 100%">
      <div class="d-flex align-center pa-3 chat-header">
        <v-icon icon="mdi-robot-outline" color="primary" class="mr-2" />
        <span class="text-subtitle-1 font-weight-bold flex-fill">AI 同桌</span>
        <v-chip size="x-small" variant="tonal" color="primary" class="mr-2">
          共享文档上下文
        </v-chip>
        <v-btn
          icon="mdi-close"
          variant="text"
          size="small"
          @click="open = false"
        />
      </div>

      <v-divider />

      <div class="flex-fill chat-body pa-3">
        <div
          v-for="msg in messages"
          :key="msg.id"
          class="d-flex mb-3"
          :class="msg.role === 'user' ? 'justify-end' : 'justify-start'"
        >
          <v-avatar
            v-if="msg.role === 'ai'"
            size="32"
            color="primary"
            class="mr-2"
          >
            <v-icon icon="mdi-robot-outline" size="18" color="white" />
          </v-avatar>
          <v-card
            :color="msg.role === 'user' ? 'primary' : 'surface'"
            :variant="msg.role === 'user' ? 'flat' : 'tonal'"
            class="msg-bubble pa-3"
            :class="msg.role"
          >
            <div class="text-body-2">{{ msg.text }}</div>
          </v-card>
          <v-avatar
            v-if="msg.role === 'user'"
            size="32"
            color="grey-lighten-2"
            class="ml-2"
          >
            <v-icon icon="mdi-account-outline" size="18" />
          </v-avatar>
        </div>

        <div
          v-if="messages.length === 0"
          class="text-center text-caption text-medium-emphasis py-8"
        >
          <v-icon icon="mdi-robot-confused-outline" size="32" class="mb-2" />
          <div>开始和 AI 同桌聊聊</div>
          <div class="mt-1">它能看到你正在写的文档</div>
        </div>
      </div>

      <v-divider />

      <div class="pa-3 chat-input-area">
        <v-textarea
          v-model="input"
          variant="outlined"
          density="compact"
          rows="2"
          auto-grow
          hide-details
          placeholder="问点什么..."
          @keydown.enter.prevent.exact="onSend"
        >
          <template #append-inner>
            <v-btn
              icon="mdi-send"
              variant="text"
              size="small"
              color="primary"
              :disabled="!input.trim()"
              @click="onSend"
            />
          </template>
        </v-textarea>
      </div>
    </div>
  </v-navigation-drawer>
</template>

<script setup lang="ts">
import { ref } from "vue";

interface ChatMessage {
  id: string;
  role: "user" | "ai";
  text: string;
  ts: number;
}

const open = ref(false);
const input = ref("");
const messages = ref<ChatMessage[]>([]);

const onSend = () => {
  const text = input.value.trim();
  if (!text) return;
  messages.value.push({
    id: `m_${Date.now()}`,
    role: "user",
    text,
    ts: Date.now(),
  });
  input.value = "";

  // mock AI 回复（接后端后替换）
  setTimeout(() => {
    messages.value.push({
      id: `m_${Date.now()}`,
      role: "ai",
      text: "（mock）我看到你的消息了，等接好后端 WebSocket 我就能真回复啦。",
      ts: Date.now(),
    });
  }, 600);
};

defineExpose({
  open: (initialText?: string) => {
    open.value = true;
    if (initialText) input.value = initialText;
  },
});
</script>

<style scoped lang="scss">
.chat-fab {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 1006;
}

.chat-drawer {
  z-index: 2000;
}

.chat-header {
  background: rgba(var(--v-theme-primary), 0.04);
}

.chat-body {
  overflow-y: auto;
  background: rgba(0, 0, 0, 0.015);
}

.msg-bubble {
  max-width: 80%;
  border-radius: 12px;

  &.user {
    border-bottom-right-radius: 4px;
  }

  &.ai {
    border-bottom-left-radius: 4px;
  }
}

.chat-input-area {
  background: rgb(var(--v-theme-surface));
}
</style>
