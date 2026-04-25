<template>
  <v-card
    class="document-editor d-flex flex-column card-shadow"
    elevation="2"
    rounded="lg"
  >
    <!-- 工具栏（不参与滚动）-->
    <div v-if="editor" class="editor-toolbar-wrap flex-shrink-0">
      <RichEditorMenubar :editor="editor" />
    </div>

    <EditorBubbleMenu v-if="editor" :editor="editor" @ai-command="onAi" />

    <v-divider />

    <!-- 内容（独立滚动）-->
    <div class="editor-body flex-fill">
      <perfect-scrollbar class="editor-scroll">
        <editor-content :editor="editor" class="editor-content" />
      </perfect-scrollbar>
    </div>

    <v-divider />

    <!-- 底栏（不参与滚动）-->
    <div
      v-if="editor"
      class="d-flex align-center px-4 py-1 text-caption text-medium-emphasis editor-footer flex-shrink-0"
    >
      <v-icon icon="mdi-text" size="14" class="mr-1" />
      {{ characters }} 字
      <v-spacer />
      <v-chip :color="saveStatusColor" size="x-small" variant="tonal">
        <v-icon :icon="saveStatusIcon" size="12" class="mr-1" />
        {{ saveStatusText }}
      </v-chip>
    </div>
  </v-card>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from "vue";
import { Editor, EditorContent, useEditor } from "@tiptap/vue-3";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Highlight from "@tiptap/extension-highlight";
import RichEditorMenubar from "./RichEditorMenubar.vue";
import EditorBubbleMenu from "./EditorBubbleMenu.vue";

interface Props {
  modelValue: string;
  saveStatus?: "idle" | "saving" | "saved" | "error";
  editable?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  saveStatus: "idle",
  editable: true,
});

const emit = defineEmits<{
  (e: "update:modelValue", value: string): void;
  (e: "ready", editor: Editor): void;
  (e: "aiCommand", command: string, payload?: any): void;
}>();

const editor = useEditor({
  content: props.modelValue,
  editable: props.editable,
  extensions: [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
    }),
    Image.configure({
      inline: false,
      allowBase64: true,
      HTMLAttributes: { class: "doc-image" },
    }),
    Highlight.configure({ multicolor: true }),
  ],
  onUpdate({ editor }) {
    emit("update:modelValue", editor.getHTML());
  },
  onCreate({ editor }) {
    emit("ready", editor as Editor);
  },
});

watch(
  () => props.modelValue,
  (val) => {
    if (!editor.value) return;
    if (val === editor.value.getHTML()) return;
    editor.value.commands.setContent(val, { emitUpdate: false } as any);
  }
);

watch(
  () => props.editable,
  (val) => editor.value?.setEditable(val)
);

const characters = computed(() => {
  if (!editor.value) return 0;
  return editor.value.getText().length;
});

const saveStatusText = computed(() => {
  switch (props.saveStatus) {
    case "saving":
      return "保存中…";
    case "saved":
      return "已保存";
    case "error":
      return "保存失败";
    default:
      return "就绪";
  }
});

const saveStatusColor = computed(() => {
  switch (props.saveStatus) {
    case "saving":
      return "warning";
    case "saved":
      return "success";
    case "error":
      return "error";
    default:
      return "grey";
  }
});

const saveStatusIcon = computed(() => {
  switch (props.saveStatus) {
    case "saving":
      return "mdi-cloud-upload-outline";
    case "saved":
      return "mdi-check-circle-outline";
    case "error":
      return "mdi-alert-circle-outline";
    default:
      return "mdi-circle-outline";
  }
});

const onAi = (command: string) => {
  const ed = editor.value;
  if (!ed) return;
  const { from, to } = ed.state.selection;
  const selectionText = ed.state.doc.textBetween(from, to, "\n");
  emit("aiCommand", command, { selectionText });
};

onBeforeUnmount(() => {
  editor.value?.destroy();
});

defineExpose({ editor });
</script>

<style scoped lang="scss">
.document-editor {
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: rgb(var(--v-theme-surface));
}

.card-shadow {
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.04),
    0 4px 16px rgba(0, 0, 0, 0.06) !important;
}

.editor-toolbar-wrap {
  background: rgba(var(--v-theme-surface-variant), 0.4);
  padding: 4px 6px;
}

// 让 RichEditorMenubar 内部的 perfect-scrollbar 在我们这里看起来融入卡片
:deep(.menuBar) {
  padding: 4px 6px !important;
  border: none !important;
  border-radius: 0 !important;
}

:deep(.menuBar .v-btn) {
  width: 36px;
  height: 36px;
  border-radius: 8px;
}

:deep(.menuBar .v-btn--active) {
  background: rgba(var(--v-theme-primary), 0.1);
  color: rgb(var(--v-theme-primary));
}

.editor-body {
  flex: 1 1 auto;
  min-height: 0;
  background: #fff;
}

.editor-scroll {
  height: 100%;
}

.editor-content {
  padding: 32px 56px;
  max-width: 920px;
  margin: 0 auto;
}

.editor-footer {
  background: rgba(0, 0, 0, 0.015);
}

.editor-content :deep(.ProseMirror) {
  outline: none;
  font-size: 1rem;
  line-height: 1.75;
  min-height: 50vh;

  > * + * {
    margin-top: 0.75em;
  }

  h1 {
    font-size: 1.875rem;
    font-weight: 700;
    margin-top: 1.4em;
  }

  h2 {
    font-size: 1.5rem;
    font-weight: 600;
    margin-top: 1.2em;
  }

  h3 {
    font-size: 1.25rem;
    font-weight: 600;
    margin-top: 1em;
  }

  p {
    margin: 0.5em 0;
  }

  ul,
  ol {
    padding-left: 1.5em;
  }

  li > p {
    margin: 0.2em 0;
  }

  blockquote {
    border-left: 3px solid rgb(var(--v-theme-primary));
    padding: 0.4em 1em;
    color: rgba(0, 0, 0, 0.65);
    background: rgba(var(--v-theme-primary), 0.04);
    border-radius: 0 6px 6px 0;
  }

  code {
    background: rgba(0, 0, 0, 0.06);
    padding: 0.1em 0.4em;
    border-radius: 4px;
    font-family: "JetBrainsMono", "Consolas", monospace;
    font-size: 0.92em;
  }

  pre {
    background: #1e1e2e;
    color: #f5f5f7;
    padding: 0.9em 1.1em;
    border-radius: 8px;
    overflow-x: auto;
    font-family: "JetBrainsMono", "Consolas", monospace;
    font-size: 0.9em;

    code {
      background: transparent;
      color: inherit;
      padding: 0;
    }
  }

  hr {
    border: none;
    border-top: 1px dashed rgba(0, 0, 0, 0.2);
    margin: 1.5em 0;
  }

  mark {
    background: rgba(255, 235, 59, 0.45);
    padding: 0 0.15em;
    border-radius: 3px;
  }

  .doc-image {
    max-width: 100%;
    border-radius: 8px;
    margin: 0.6em 0;
  }
}
</style>
