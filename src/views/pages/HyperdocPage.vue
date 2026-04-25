<template>
  <v-container class="hyperdoc-container py-4">
    <div class="d-flex align-center mb-4">
      <v-btn
        prepend-icon="mdi-arrow-left"
        variant="text"
        @click="goBack"
      >
        返回工作区
      </v-btn>
      <v-spacer></v-spacer>
      <v-text-field
        v-model="title"
        variant="plain"
        hide-details
        density="comfortable"
        placeholder="文档标题"
        class="title-input mx-4"
        @blur="saveTitle"
      ></v-text-field>
      <v-spacer></v-spacer>
      <v-chip
        :color="saveStatusColor"
        size="small"
        variant="tonal"
        class="mr-2"
      >
        <v-icon :icon="saveStatusIcon" size="14" class="mr-1" />
        {{ saveStatusText }}
      </v-chip>
    </div>

    <v-card class="editor-card pa-6" elevation="2">
      <div v-if="loading" class="d-flex align-center justify-center" style="min-height: 400px">
        <v-progress-circular indeterminate color="primary" />
      </div>
      <div v-else-if="!tile" class="text-center py-12">
        <v-icon icon="mdi-file-question-outline" size="48" color="grey" />
        <div class="text-grey mt-2">未找到文档</div>
      </div>
      <editor-content
        v-else
        :editor="editor"
        class="hyperdoc-editor"
      />
    </v-card>
  </v-container>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Editor, EditorContent } from "@tiptap/vue-3";
import StarterKit from "@tiptap/starter-kit";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import { useSnackbarStore } from "@/stores/snackbarStore";

const route = useRoute();
const router = useRouter();
const workspaceStore = useWorkspaceStore();
const snackbarStore = useSnackbarStore();

const tileId = computed(() => route.params.id as string);

const tile = computed(() => workspaceStore.findTile(tileId.value));
const title = ref("");
const loading = ref(true);
const saveStatus = ref<"idle" | "saving" | "saved" | "error">("idle");
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let editor: Editor | null = null;
const editorRef = ref<Editor | null>(null);

const saveStatusText = computed(() => {
  switch (saveStatus.value) {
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
  switch (saveStatus.value) {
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
  switch (saveStatus.value) {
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

const goBack = () => {
  router.push("/board");
};

const saveTitle = async () => {
  if (!tile.value) return;
  if (title.value.trim() && title.value !== tile.value.title) {
    await workspaceStore.updateTile(tile.value.id, { title: title.value.trim() });
  }
};

const scheduleContentSave = () => {
  if (saveTimer) clearTimeout(saveTimer);
  saveStatus.value = "saving";
  saveTimer = setTimeout(async () => {
    if (!tile.value || tile.value.source?.kind !== "hyperdoc" || !editor) return;
    try {
      await workspaceStore.writeText(tile.value.source.relPath, editor.getHTML());
      saveStatus.value = "saved";
    } catch (e) {
      console.error(e);
      saveStatus.value = "error";
      snackbarStore.showErrorMessage("保存失败");
    }
  }, 600);
};

const initEditor = (initialContent: string) => {
  editor = new Editor({
    content: initialContent || "<p></p>",
    extensions: [StarterKit],
    onUpdate: () => {
      scheduleContentSave();
    },
  });
  editorRef.value = editor;
};

onMounted(async () => {
  await workspaceStore.init();
  if (!tile.value || tile.value.kind !== "hyperdoc" || tile.value.source?.kind !== "hyperdoc") {
    loading.value = false;
    return;
  }
  title.value = tile.value.title;
  try {
    const content = await workspaceStore.readText(tile.value.source.relPath);
    initEditor(content);
  } catch (e) {
    console.error(e);
    snackbarStore.showErrorMessage("文档加载失败");
    initEditor("");
  } finally {
    loading.value = false;
  }
});

watch(tile, (t) => {
  if (t) title.value = t.title;
});

onBeforeUnmount(() => {
  if (saveTimer) clearTimeout(saveTimer);
  editor?.destroy();
});
</script>

<style scoped lang="scss">
.hyperdoc-container {
  max-width: 900px;
}

.title-input :deep(input) {
  font-size: 1.25rem;
  font-weight: 600;
}

.editor-card {
  min-height: 60vh;
  border-radius: 12px;
}

.hyperdoc-editor :deep(.ProseMirror) {
  outline: none;
  min-height: 50vh;
  font-size: 1rem;
  line-height: 1.7;

  p {
    margin: 0.6em 0;
  }

  h1,
  h2,
  h3 {
    font-weight: 600;
    margin: 1em 0 0.4em;
  }

  ul,
  ol {
    padding-left: 1.5em;
  }

  code {
    background: rgba(0, 0, 0, 0.06);
    padding: 0.1em 0.35em;
    border-radius: 4px;
    font-family: "JetBrainsMono", monospace;
  }

  pre {
    background: #f5f5f5;
    padding: 0.75em 1em;
    border-radius: 6px;
    overflow-x: auto;
  }

  blockquote {
    border-left: 3px solid #ccc;
    padding-left: 1em;
    color: #666;
  }
}
</style>
