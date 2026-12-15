<template>
  <div
    v-if="visible"
    class="fixed inset-0 z-[110] flex items-center justify-center bg-mask-60-1 p-4"
    @click.self="emit('close')"
  >
    <section
      role="dialog"
      aria-modal="true"
      :aria-label="t('referral.multi.myTeam')"
      class="flex h-[704px] max-h-[calc(100vh-32px)] w-[480px] max-w-full flex-col overflow-hidden rounded-[8px] bg-bg-1 text-text-1"
    >
      <header class="relative flex h-[56px] shrink-0 items-center justify-center bg-bg-2">
        <h2 class="text-lg font-bold">{{ t('referral.multi.myTeam') }}</h2>
        <button
          type="button"
          class="absolute right-4 flex size-7 items-center justify-center rounded-[4px] bg-opacity-10"
          :aria-label="t('referral.closeDialog')"
          @click="emit('close')"
        >
          <CloseIcon class="size-3 text-text-1" />
        </button>
      </header>

      <div class="flex min-h-0 flex-1 flex-col gap-3 p-4">
        <div class="grid shrink-0 grid-cols-3 gap-2">
          <button
            v-for="(stat, index) in stats"
            :key="stat.key"
            type="button"
            :aria-pressed="activeStat === index"
            class="flex h-[76px] flex-col items-center justify-center gap-1 rounded-[8px]"
            :class="activeStat === index ? 'bg-theme-primary text-text-4' : 'bg-bg-2 text-text-2'"
            @click="activeStat = index"
          >
            <span class="text-xl font-bold leading-6">{{ stat.value }}</span>
            <span class="text-sm">{{ stat.label }}</span>
          </button>
        </div>

        <form
          class="flex h-[42px] shrink-0 items-center gap-2 rounded-[8px] border border-opacity-10 bg-bg-1 px-3"
          role="search"
          @submit.prevent
        >
          <SearchIcon class="size-4 shrink-0 text-text-3" aria-hidden="true" />
          <input
            v-model="memberKeyword"
            type="search"
            :aria-label="t(`${prefix}.memberIdPlaceholder`)"
            :placeholder="t(`${prefix}.memberIdPlaceholder`)"
            class="min-w-0 flex-1 bg-transparent text-sm text-text-1 outline-none placeholder:text-text-3"
          />
        </form>

        <div class="min-h-0 flex-1 overflow-auto rounded-[8px] bg-bg-2">
          <table class="w-full table-fixed text-center text-base leading-6">
            <colgroup>
              <col class="w-[14%]" />
              <col class="w-[30%]" />
              <col class="w-[24%]" />
              <col class="w-[32%]" />
            </colgroup>
            <thead class="sticky top-0 z-[1] bg-bg-2 text-text-2">
              <tr>
                <th
                  v-for="column in columns"
                  :key="column"
                  scope="col"
                  class="h-[52px] px-2 font-normal"
                >
                  {{ t(`${prefix}.${column}`) }}
                </th>
              </tr>
            </thead>
            <tbody v-if="!loading && !error">
              <tr v-for="row in filteredRows" :key="row.id + row.rank" class="odd:bg-bg-3">
                <td class="h-[52px] px-2">{{ row.rank }}</td>
                <td class="truncate px-2">{{ row.account }}</td>
                <td class="truncate px-2">{{ row.id }}</td>
                <td class="truncate px-2">{{ row.performance }}</td>
              </tr>
              <tr v-if="filteredRows.length === 0">
                <td colspan="4" class="h-24 text-text-2">{{ t('common.noData') }}</td>
              </tr>
            </tbody>
            <tbody v-else>
              <tr>
                <td colspan="4" class="h-24 text-text-2">
                  <button v-if="error" type="button" class="text-theme-primary" @click="reload">
                    {{ error === 'common.loadFailed' ? t(error) : error }} · {{ t('common.retry') }}
                  </button>
                  <span v-else>{{ t('common.loading') }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import CloseIcon from '@/static/svg/close.svg?component'
import SearchIcon from '@/static/svg/search-icon.svg?component'
import { queryMultiAgentTeam } from '@/api/modules/agent'
import { useAgentData } from '../useAgentData'
import { useAgentContext } from '../useAgentContext'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{ visible: boolean }>()
const emit = defineEmits<{ close: [] }>()
const prefix = 'referral.multi.teamPage'
const { t } = useI18n()
const activeStat = ref(0)
const memberKeyword = ref('')
const columns = ['rank', 'account', 'id', 'performance'] as const
const { currencyCode, channelId, contextKey } = useAgentContext()
const { data, loading, error, reload } = useAgentData(
  () => (props.visible ? `${contextKey.value}:${activeStat.value}` : null),
  () =>
    queryMultiAgentTeam(
      { perfType: ([1, 2, 3] as const)[activeStat.value] ?? 1, currencyCode: currencyCode.value },
      { channelId: channelId.value }
    )
)
const stats = computed(() => [
  {
    key: 'team',
    label: t('referral.multi.teamUsers'),
    value: data.value?.teamTotal ?? (loading.value ? '…' : 0)
  },
  {
    key: 'recharge',
    label: t('referral.multi.rechargeUsers'),
    value: data.value?.totalRechargeNum ?? (loading.value ? '…' : 0)
  },
  {
    key: 'active',
    label: t(`${prefix}.activeToday`),
    value: data.value?.teamBetNum ?? (loading.value ? '…' : 0)
  }
])
const filteredRows = computed(() => {
  const keyword = memberKeyword.value.trim().toLowerCase()
  return (data.value?.memberList ?? [])
    .filter(member => {
      if (!keyword) return true
      return `${member.userAccount ?? ''} ${member.userId ?? ''}`.toLowerCase().includes(keyword)
    })
    .map((member, index) => ({
      rank: index + 1,
      account: member.userAccount ?? '—',
      id: String(member.userId ?? '—'),
      performance: member.betAmount ?? 0
    }))
})
</script>
