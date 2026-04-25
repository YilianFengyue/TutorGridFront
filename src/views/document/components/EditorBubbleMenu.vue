<template>
  <bubble-menu
    :editor="editor"
    :tippy-options="{ duration: 120, placement: 'top' }"
    :should-show="shouldShow"
  >
    <v-card class="bubble-menu-card" elevation="6">
      <div class="d-flex align-center pa-1">
        <!-- 格式化区 -->
        <div class="d-flex align-center">
          <BubbleBtn
            icon="mdi-format-bold"
            tooltip="加粗"
            :active="editor.isActive('bold')"
            @click="editor.chain().focus().toggleBold().run()"
          />
          <BubbleBtn
            icon="mdi-format-italic"
            tooltip="斜体"
            :active="editor.isActive('italic')"
            @click="editor.chain().focus().toggleItalic().run()"
          />
          <BubbleBtn
            icon="mdi-format-strikethrough"
            tooltip="删除线"
            :active="editor.isActive('strike')"
            @click="editor.chain().focus().toggleStrike().run()"
          />
          <BubbleBtn
            icon="mdi-code-tags"
            tooltip="行内代码"
            :active="editor.isActive('code')"
            @click="editor.chain().focus().toggleCode().run()"
          />
        </div>

        <v-divider vertical class="mx-1" />

        <!-- 用户主导命令 -->
        <div class="d-flex align-center">
          <BubbleBtn
            icon="mdi-send-variant-outline"
            tooltip="发送到 Chat"
            color="primary"
            @click="emit('aiCommand', 'send-to-chat')"
          />
          <BubbleBtn
            icon="mdi-pencil-outline"
            tooltip="改写"
            color="primary"
            @click="emit('aiCommand', 'rewrite-selection')"
          />
          <BubbleBtn
            icon="mdi-flash-outline"
            tooltip="帮我做这件事"
            color="warning"
            @click="emit('aiCommand', 'do-task')"
          />
        </div>

        <v-divider vertical class="mx-1" />

        <!-- AI 学习命令 -->
        <div class="d-flex align-center">
          <BubbleBtn
            icon="mdi-message-text-outline"
            tooltip="讲解"
            color="primary"
            @click="emit('aiCommand', 'explain-selection')"
          />
          <BubbleBtn
            icon="mdi-text-short"
            tooltip="总结"
            color="primary"
            @click="emit('aiCommand', 'summarize-selection')"
          />
          <BubbleBtn
            icon="mdi-text-long"
            tooltip="续写"
            color="primary"
            @click="emit('aiCommand', 'continue-writing')"
          />
          <BubbleBtn
            icon="mdi-help-circle-outline"
            tooltip="出测验"
            color="primary"
            @click="emit('aiCommand', 'generate-quiz')"
          />
          <BubbleBtn
            icon="mdi-cards-outline"
            tooltip="生成闪卡"
            color="primary"
            @click="emit('aiCommand', 'generate-flashcards')"
          />
        </div>

        <v-divider vertical class="mx-1" />

        <!-- 知识库 -->
        <div class="d-flex align-center">
          <BubbleBtn
            icon="mdi-bookshelf"
            tooltip="问知识库"
            color="success"
            @click="emit('aiCommand', 'rag-query')"
          />
        </div>
      </div>
    </v-card>
  </bubble-menu>
</template>

<script setup lang="ts">
import type { Editor } from "@tiptap/vue-3";
import { BubbleMenu } from "@tiptap/vue-3";
import { h } from "vue";

defineProps<{ editor: Editor }>();

const emit = defineEmits<{
  (e: "aiCommand", command: string): void;
}>();

const shouldShow = ({ editor, from, to }: any) => {
  // 仅在选中非空文本时显示
  return from !== to && !editor.state.selection.empty;
};

const BubbleBtn = (p: {
  icon: string;
  tooltip: string;
  active?: boolean;
  color?: string;
  onClick?: () => void;
}) => {
  return h(
    "button",
    {
      class: ["bubble-btn", { "bubble-btn--active": p.active }],
      "data-color": p.color || "default",
      title: p.tooltip,
      onClick: () => p.onClick?.(),
    },
    [
      h("i", {
        class: ["mdi", p.icon, "v-icon"],
        style: "font-size: 18px;",
      }),
    ]
  );
};
</script>

<style scoped lang="scss">
.bubble-menu-card {
  border-radius: 10px;
  background: rgb(var(--v-theme-surface));
  border: 1px solid rgba(0, 0, 0, 0.08);
}

:deep(.bubble-btn) {
  appearance: none;
  background: transparent;
  border: none;
  width: 30px;
  height: 30px;
  border-radius: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: rgba(0, 0, 0, 0.72);
  margin: 0 1px;
  transition: background 0.15s, color 0.15s, transform 0.15s;

  &:hover {
    background: rgba(0, 0, 0, 0.06);
    transform: translateY(-1px);
  }

  &.bubble-btn--active {
    background: rgba(var(--v-theme-primary), 0.14);
    color: rgb(var(--v-theme-primary));
  }

  &[data-color="primary"]:hover {
    background: rgba(var(--v-theme-primary), 0.1);
    color: rgb(var(--v-theme-primary));
  }

  &[data-color="warning"]:hover {
    background: rgba(var(--v-theme-warning), 0.12);
    color: rgb(var(--v-theme-warning));
  }

  &[data-color="success"]:hover {
    background: rgba(var(--v-theme-success), 0.12);
    color: rgb(var(--v-theme-success));
  }
}
</style>
