<template>
  <v-card
    class="document-editor d-flex flex-column card-shadow"
    elevation="0"
  >
    <!-- 工具栏（不参与滚动）-->
    <div v-if="editor" class="editor-toolbar-wrap flex-shrink-0">
      <RichEditorMenubar :editor="editor" />
    </div>

    <EditorBubbleMenu v-if="editor" :editor="editor" @ai-command="onAi" />

    <SlashCommandMenu
      :open="slashState.open"
      :top="slashState.top"
      :left="slashState.left"
      :query="slashState.query"
      :items="SLASH_ITEMS"
      :active-index="slashState.activeIndex"
      @select="onSlashSelect"
      @hover="(i) => (slashState.activeIndex = i)"
    />

    <v-divider />

    <!-- 内容（独立滚动）-->
    <div class="editor-body flex-fill">
      <div class="editor-scroll">
        <editor-content :editor="editor" class="editor-content editor-frame" />
      </div>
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
import { computed, onBeforeUnmount, reactive, watch } from "vue";
import { Editor, EditorContent, useEditor } from "@tiptap/vue-3";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Highlight from "@tiptap/extension-highlight";
import RichEditorMenubar from "./RichEditorMenubar.vue";
import EditorBubbleMenu from "./EditorBubbleMenu.vue";
import { AiBlock } from "../extensions/ai-block";
import {
  PLACEHOLDER_LABELS,
  makeAiBlockId,
} from "../extensions/ai-block-types";
import {
  resolveMockBlock,
  mockAgentProgress,
} from "../extensions/mock-ai-data";
import SlashCommandMenu from "../extensions/SlashCommandMenu.vue";
import type { SlashItem } from "../extensions/SlashCommandMenu.vue";
import {
  SLASH_ITEMS,
  filterSlashItems,
} from "../extensions/slash-command-items";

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

const slashState = reactive({
  open: false,
  query: "",
  slashFrom: -1,
  top: 0,
  left: 0,
  activeIndex: 0,
});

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
    AiBlock,
  ],
  editorProps: {
    handleKeyDown(_view, event) {
      if (!slashState.open) return false;
      const filtered = filterSlashItems(SLASH_ITEMS, slashState.query);
      if (event.key === "ArrowDown") {
        if (filtered.length === 0) return true;
        slashState.activeIndex =
          (slashState.activeIndex + 1) % filtered.length;
        return true;
      }
      if (event.key === "ArrowUp") {
        if (filtered.length === 0) return true;
        slashState.activeIndex =
          (slashState.activeIndex - 1 + filtered.length) % filtered.length;
        return true;
      }
      if (event.key === "Enter") {
        const pick = filtered[slashState.activeIndex];
        if (!pick) return true;
        onSlashSelect(pick);
        return true;
      }
      if (event.key === "Escape") {
        closeSlash();
        return true;
      }
      return false;
    },
  },
  onUpdate({ editor }) {
    emit("update:modelValue", editor.getHTML());
    updateSlashFromEditor();
  },
  onSelectionUpdate() {
    updateSlashFromEditor();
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

const PLACEHOLDER_DELAY_MS = 2200;
const AGENT_STEP_INTERVAL_MS = 1600;

const runAiCommand = (command: string, selectionText: string) => {
  const ed = editor.value;
  if (!ed) return;
  const blockId = makeAiBlockId();
  ed.chain()
    .focus()
    .insertAiBlock({
      id: blockId,
      kind: "placeholder",
      command,
      createdBy: "ai",
      data: { label: PLACEHOLDER_LABELS[command] || "AI 思考中" },
    })
    .run();

  setTimeout(() => {
    if (!editor.value || editor.value.isDestroyed) return;
    const resolved = resolveMockBlock({ command, selectionText });
    editor.value.commands.updateAiBlockById(blockId, {
      kind: resolved.kind,
      data: resolved.data,
    });
    if (resolved.kind === "agent") {
      runMockAgentTimeline(blockId, resolved.data);
    }
  }, PLACEHOLDER_DELAY_MS);
};

const runMockAgentTimeline = (blockId: string, initialData: any) => {
  let step = 0;
  let current = initialData;
  const tick = () => {
    if (!editor.value || editor.value.isDestroyed) return;
    const next = mockAgentProgress(current, step);
    editor.value.commands.updateAiBlockById(blockId, { data: next });
    current = next;
    step += 1;
    if (next.done) return;
    if (next.awaitingPrompt) return;
    setTimeout(tick, AGENT_STEP_INTERVAL_MS);
  };
  setTimeout(tick, AGENT_STEP_INTERVAL_MS);
};

const onAi = (command: string) => {
  const ed = editor.value;
  if (!ed) return;
  const { from, to } = ed.state.selection;
  const selectionText = ed.state.doc.textBetween(from, to, "\n");
  emit("aiCommand", command, { selectionText });
  if (command === "send-to-chat") return;
  ed.chain().focus().setTextSelection(to).run();
  runAiCommand(command, selectionText);
};

const closeSlash = () => {
  slashState.open = false;
  slashState.query = "";
  slashState.slashFrom = -1;
  slashState.activeIndex = 0;
};

const updateSlashFromEditor = () => {
  const ed = editor.value;
  if (!ed) {
    closeSlash();
    return;
  }
  const { selection } = ed.state;
  if (!selection.empty) {
    if (slashState.open) closeSlash();
    return;
  }
  const cursor = selection.from;
  const $pos = ed.state.doc.resolve(cursor);
  if (!$pos.parent.isTextblock) {
    if (slashState.open) closeSlash();
    return;
  }
  const parentStart = $pos.start();
  const textBefore = ed.state.doc.textBetween(parentStart, cursor, "\n");
  const match = /(?:^|\s)(\/)([一-龥\w-]*)$/.exec(textBefore);
  if (!match) {
    if (slashState.open) closeSlash();
    return;
  }
  const slashOffset = match.index + match[0].indexOf("/");
  const slashPos = parentStart + slashOffset;
  const coords = ed.view.coordsAtPos(slashPos);

  slashState.slashFrom = slashPos;
  slashState.query = match[2] || "";
  slashState.top = coords.bottom + 4;
  slashState.left = coords.left;
  if (!slashState.open) {
    slashState.open = true;
    slashState.activeIndex = 0;
  } else {
    const filtered = filterSlashItems(SLASH_ITEMS, slashState.query);
    if (slashState.activeIndex >= filtered.length) {
      slashState.activeIndex = 0;
    }
  }
};

const onSlashSelect = (item: SlashItem) => {
  const ed = editor.value;
  if (!ed) return;
  const slashFrom = slashState.slashFrom;
  const cursorTo = ed.state.selection.from;
  closeSlash();
  if (slashFrom < 0) return;
  ed.chain()
    .focus()
    .deleteRange({ from: slashFrom, to: cursorTo })
    .run();
  runAiCommand(item.command, "");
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
  border: 1px solid rgba(30, 41, 59, 0.12);
  border-radius: 10px;
  background: #fff;
}

.card-shadow {
  box-shadow:
    0 1px 2px rgba(15, 23, 42, 0.06),
    0 12px 28px rgba(15, 23, 42, 0.08) !important;
}

.editor-toolbar-wrap {
  background: #fff;
  border-bottom: 1px solid rgba(30, 41, 59, 0.08);
  padding: 8px 10px;
}

// 让 RichEditorMenubar 内部的 perfect-scrollbar 在我们这里看起来融入卡片
:deep(.menuBar) {
  padding: 0 !important;
  border: none !important;
  border-radius: 0 !important;
}

:deep(.menuBar .v-btn) {
  width: 40px;
  height: 40px;
  border-radius: 6px;
  color: rgba(17, 24, 39, 0.82);
}

:deep(.menuBar .v-btn--active) {
  background: rgba(30, 41, 59, 0.1);
  color: rgb(var(--v-theme-primary));
}

.editor-body {
  flex: 1 1 auto;
  min-height: 0;
  background: #fafafa;
  padding: 28px 30px;
  overflow: hidden;
}

.editor-scroll {
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  padding-right: 8px;
  scrollbar-gutter: stable;
}

.editor-content {
  max-width: 980px;
  margin: 0 auto;
}

.editor-frame {
  min-height: 100%;
  padding: 30px 34px;
  border: 2px solid #c6ccd6;
  border-radius: 8px;
  background: #fff;
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.8),
    0 1px 2px rgba(15, 23, 42, 0.04);
}

.editor-footer {
  min-height: 34px;
  border-top: 1px solid rgba(30, 41, 59, 0.08);
  background: #fff;
}

.editor-content :deep(.ProseMirror) {
  outline: none;
  font-size: 1rem;
  line-height: 1.75;
  min-height: 100%;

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
    padding: 0.45em 1em;
    color: rgba(0, 0, 0, 0.65);
    background: rgba(var(--v-theme-primary), 0.045);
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

.editor-scroll::-webkit-scrollbar {
  width: 10px;
}

.editor-scroll::-webkit-scrollbar-track {
  background: transparent;
}

.editor-scroll::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.38);
  border: 2px solid #fafafa;
  border-radius: 999px;
}

.editor-scroll::-webkit-scrollbar-thumb:hover {
  background: rgba(71, 85, 105, 0.55);
}

@media (max-width: 959px) {
  .document-editor {
    height: 72vh;
  }

  .editor-body {
    padding: 18px;
  }

  .editor-frame {
    padding: 22px 20px;
  }
}
</style>
