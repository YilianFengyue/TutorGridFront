<template>
  <v-card
    class="aside-panel d-flex flex-column card-shadow"
    elevation="0"
  >
    <v-tabs
      v-model="activeTab"
      color="primary"
      grow
      height="64"
      class="aside-tabs flex-shrink-0"
    >
      <v-tab value="files">
        <v-icon icon="mdi-folder-outline" size="20" class="mr-2" />
        工作区文件
        <v-chip
          v-if="fileTiles.length"
          size="x-small"
          variant="tonal"
          color="primary"
          class="ml-2"
        >
          {{ fileTiles.length }}
        </v-chip>
      </v-tab>
      <v-tab value="card">
        <v-icon icon="mdi-card-text-outline" size="20" class="mr-2" />
        节点详情
      </v-tab>
    </v-tabs>

    <v-divider />

    <v-window v-model="activeTab" class="aside-window flex-fill">
      <!-- 文件列表 Tab -->
      <v-window-item value="files">
        <div class="aside-scroll">
          <v-list
            density="comfortable"
            lines="two"
            nav
            class="file-list px-2 py-1"
          >
            <v-list-item
              v-for="tile in fileTiles"
              :key="tile.id"
              :title="tile.title"
              :subtitle="subtitleFor(tile)"
              rounded="md"
              link
              class="file-list-item"
              @click="$emit('inspectFile', tile)"
            >
              <template #prepend>
                <v-icon
                  :icon="iconFor(tile)"
                  :color="colorFor(tile)"
                  size="22"
                />
              </template>
            </v-list-item>
          </v-list>

          <div
            v-if="fileTiles.length === 0"
            class="text-center text-caption text-medium-emphasis py-8 px-4"
          >
            <v-icon icon="mdi-folder-open-outline" size="32" class="mb-2" />
            <div>工作区暂无文件</div>
            <div class="mt-1">回到工作区拖入文件即可</div>
          </div>
        </div>
      </v-window-item>

      <!-- 节点详情 Tab -->
      <v-window-item value="card">
        <div class="aside-scroll">
          <div class="px-3 py-3">
            <!-- 活跃 Agent -->
            <v-card
              v-if="activeAgent"
              variant="flat"
              rounded="md"
              class="aside-info-card aside-info-card--warning pa-3 mb-3"
            >
              <div class="d-flex align-center mb-2">
                <v-icon icon="mdi-flash" size="18" class="mr-2" />
                <span class="text-subtitle-2 font-weight-bold flex-fill">
                  活跃 Agent
                </span>
                <v-btn
                  size="x-small"
                  icon="mdi-close"
                  variant="text"
                  @click="$emit('dismissAgent')"
                />
              </div>
              <div class="text-body-2 mb-1">{{ activeAgent.title }}</div>
              <div class="text-caption text-medium-emphasis">
                phase: {{ activeAgent.phase }} · worker:
                {{ activeAgent.worker || "—" }}
              </div>
              <v-progress-linear
                :model-value="activeAgent.progress * 100"
                color="warning"
                height="4"
                rounded
                class="mt-2"
              />
            </v-card>

            <!-- 选中卡片详情 -->
            <v-card
              v-if="selectedCard"
              variant="flat"
              rounded="md"
              class="aside-info-card pa-3 mb-3"
            >
              <div class="d-flex align-center mb-2">
                <v-icon
                  :icon="selectedCard.icon || 'mdi-card-text-outline'"
                  size="18"
                  class="mr-2"
                />
                <span class="text-subtitle-2 font-weight-bold flex-fill">
                  {{ selectedCard.title || "卡片详情" }}
                </span>
                <v-btn
                  size="x-small"
                  icon="mdi-close"
                  variant="text"
                  @click="$emit('clearCard')"
                />
              </div>
              <div class="text-body-2 text-medium-emphasis">
                {{ selectedCard.detail || "暂无详情" }}
              </div>
            </v-card>

            <!-- 空态 -->
            <div
              v-if="!activeAgent && !selectedCard"
              class="text-center text-caption text-medium-emphasis py-12"
            >
              <v-icon icon="mdi-card-search-outline" size="32" class="mb-2" />
              <div>点击文档中的 AI 卡片</div>
              <div class="mt-1">详情会在这里展示</div>
            </div>
          </div>
        </div>
      </v-window-item>
    </v-window>
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import type { Tile } from "@/stores/workspaceStore";

interface ActiveAgent {
  title: string;
  phase: string;
  worker?: string;
  progress: number;
}

interface SelectedCard {
  title?: string;
  icon?: string;
  detail?: string;
}

const props = defineProps<{
  activeAgent?: ActiveAgent | null;
  selectedCard?: SelectedCard | null;
}>();

defineEmits<{
  (e: "dismissAgent"): void;
  (e: "clearCard"): void;
  (e: "inspectFile", tile: Tile): void;
}>();

const workspaceStore = useWorkspaceStore();
const activeTab = ref<"files" | "card">("files");

const fileTiles = computed(() =>
  workspaceStore.tiles.filter((t) => t.kind === "file")
);

watch(
  () => [props.activeAgent, props.selectedCard],
  ([a, c]) => {
    if (a || c) activeTab.value = "card";
  }
);

const iconFor = (tile: Tile) => {
  if (tile.source?.kind !== "file") return "mdi-file-outline";
  switch (tile.source.ext) {
    case "pdf":
      return "mdi-file-pdf-box";
    case "pptx":
    case "ppt":
      return "mdi-file-powerpoint-box";
    case "docx":
    case "doc":
      return "mdi-file-word-box";
    case "xlsx":
    case "xls":
      return "mdi-file-excel-box";
    case "md":
      return "mdi-language-markdown";
    case "png":
    case "jpg":
    case "jpeg":
    case "gif":
    case "webp":
    case "bmp":
      return "mdi-image-outline";
    default:
      return "mdi-file-outline";
  }
};

const colorFor = (tile: Tile) => {
  if (tile.source?.kind !== "file") return "grey";
  switch (tile.source.ext) {
    case "pdf":
      return "red";
    case "pptx":
    case "ppt":
      return "orange";
    case "docx":
    case "doc":
      return "blue";
    case "xlsx":
    case "xls":
      return "green";
    case "md":
      return "purple";
    default:
      return "grey-darken-1";
  }
};

const subtitleFor = (tile: Tile) => {
  if (tile.source?.kind !== "file") return "";
  const sizeKb = (tile.source.size / 1024).toFixed(1);
  return `${tile.source.ext.toUpperCase()} · ${sizeKb} KB`;
};

</script>

<style scoped lang="scss">

</style>
