import { useState, useEffect } from 'react';
import {
  Search, MapPin, Grid3X3, AlertTriangle, ChevronDown, ChevronUp, Hash,
  X, Crosshair, Maximize2, Store, Tag, Users, Navigation,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import useBoothData from '@/hooks/useBoothData';
import MapOverlay from '@/components/MapOverlay';
import type { BoothGroup, Booth } from '@/types/booth';

function BoothDetail({
  boothId,
  booths,
  phase,
  onClose,
  onShowMap,
}: {
  boothId: string;
  booths: Booth[];
  phase: string;
  onClose: () => void;
  onShowMap: () => void;
}) {
  const booth = booths.find((b) => b.id === boothId);
  if (!booth) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div className="flex items-center gap-2">
            <Store className="h-5 w-5 text-pink-500" />
            <h3 className="text-lg font-bold text-gray-900">摊位详情</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-4">
          {/* Booth ID & Type */}
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-pink-50 text-pink-600">
              <span className="text-xl font-bold">{booth.number}</span>
            </div>
            <div className="flex-1">
              <div className="text-xs text-gray-500">摊位编号</div>
              <div className="text-xl font-bold text-gray-900">{booth.id}</div>
            </div>
            <Badge
              className={`text-xs ${
                booth.type === '企业'
                  ? 'bg-blue-100 text-blue-700 hover:bg-blue-100'
                  : booth.type === '创作者'
                    ? 'bg-purple-100 text-purple-700 hover:bg-purple-100'
                    : 'bg-green-100 text-green-700 hover:bg-green-100'
              }`}
            >
              {booth.type}
            </Badge>
          </div>

          {/* IP - only show if present */}
          {booth.ip && (
            <div>
              <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
                <Tag className="h-3.5 w-3.5" />
                IP
              </div>
              <div className="rounded-lg bg-pink-50 px-3 py-2 text-sm font-semibold text-pink-700">
                {booth.ip}
              </div>
            </div>
          )}

          {/* Club Name - show if present (includes single-name booths) */}
          {booth.club && (
            <div>
              <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
                <Users className="h-3.5 w-3.5" />
                社团名
              </div>
              <div className="rounded-lg bg-gray-50 px-3 py-2 text-sm font-medium text-gray-800">
                {booth.club}
              </div>
            </div>
          )}

          {/* Full Name fallback - only when both ip and club are empty */}
          {!booth.ip && !booth.club && (
            <div>
              <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
                <Store className="h-3.5 w-3.5" />
                摊位名称
              </div>
              <div className="rounded-lg bg-gray-50 px-3 py-2 text-sm font-medium text-gray-800">
                {booth.name}
              </div>
            </div>
          )}

          {/* Info Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border px-3 py-2">
              <div className="flex items-center gap-1 text-xs text-gray-500 mb-0.5">
                <MapPin className="h-3 w-3" />
                展馆
              </div>
              <div className="text-sm font-semibold text-gray-800">{booth.hall}</div>
            </div>
            <div className="rounded-lg border px-3 py-2">
              <div className="flex items-center gap-1 text-xs text-gray-500 mb-0.5">
                <Maximize2 className="h-3 w-3" />
                尺寸
              </div>
              <div className="text-sm font-semibold text-gray-800">
                {booth.w} x {booth.h}
              </div>
            </div>
          </div>

          {/* Coordinates */}
          <div className="rounded-lg border px-3 py-2">
            <div className="flex items-center gap-1 text-xs text-gray-500 mb-0.5">
              <Crosshair className="h-3 w-3" />
              地图坐标
            </div>
            <div className="text-sm font-mono text-gray-800">
              X: {booth.x} &nbsp; Y: {booth.y}
            </div>
          </div>

          {/* Phase */}
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Badge variant="secondary" className="text-xs">
              {phase === 'A' ? '一期' : '二期'}
            </Badge>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t px-5 py-3 space-y-2">
          <Button
            onClick={onShowMap}
            className="w-full bg-pink-500 hover:bg-pink-600"
          >
            <Navigation className="h-4 w-4 mr-1.5" />
            查看地图位置
          </Button>
          <Button
            onClick={onClose}
            variant="outline"
            className="w-full"
          >
            关闭
          </Button>
        </div>
      </div>
    </div>
  );
}

function GroupCard({
  group,
  filter,
  onSelectBooth,
}: {
  group: BoothGroup;
  filter: string;
  onSelectBooth: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const realCount = group.booths.filter((b) => !b.isMissing).length;
  const missingCount = group.booths.filter((b) => b.isMissing).length;

  const hasFilterMatch = filter && group.booths.some((b) => b.isFiltered && !b.isMissing);
  const isOpen = expanded || hasFilterMatch;

  useEffect(() => {
    if (hasFilterMatch) setExpanded(true);
  }, [filter]);

  const toggle = () => setExpanded((v) => !v);

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-gray-50/80 shadow-sm">
      <button
        onClick={toggle}
        className="flex w-full items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-2.5 text-left hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-pink-500 shrink-0" />
          <h2 className="font-semibold text-gray-900">{group.label}</h2>
          <Badge variant="secondary" className="text-xs">
            {realCount} 摊位
            {missingCount > 0 && (
              <span className="ml-1 text-red-500">+{missingCount} 空位</span>
            )}
          </Badge>
          {hasFilterMatch && (
            <Badge className="bg-pink-100 text-pink-600 text-xs">匹配</Badge>
          )}
        </div>
        {isOpen ? (
          <ChevronUp className="h-4 w-4 text-gray-400" />
        ) : (
          <ChevronDown className="h-4 w-4 text-gray-400" />
        )}
      </button>
      {isOpen && (
        <div className="bg-white px-3 py-3">
          <div className="flex flex-wrap gap-1.5">
            {group.booths.map((booth, idx) => {
              if (booth.isMissing) {
                return (
                  <div
                    key={`missing-${idx}`}
                    className="flex items-center rounded border border-red-200 bg-red-50 px-2 py-1"
                    title="空位"
                  >
                    <span className="text-[11px] font-medium text-red-400 line-through">
                      {booth.id}
                    </span>
                  </div>
                );
              }

              const isHighlighted = filter && booth.isFiltered;
              const isDimmed = filter && !booth.isFiltered;
              // Display label: IP if present, else club name (truncated)
              const label = booth.ip
                ? (booth.ip.length > 5 ? booth.ip.slice(0, 4) + '..' : booth.ip)
                : (booth.club.length > 5 ? booth.club.slice(0, 4) + '..' : booth.club);

              return (
                <button
                  key={booth.id}
                  onClick={() => onSelectBooth(booth.id)}
                  className={`
                    flex flex-col items-center rounded border px-1.5 py-1 transition-all min-w-[44px]
                    ${
                      isHighlighted
                        ? 'border-pink-300 bg-pink-100 shadow-sm ring-1 ring-pink-200'
                        : isDimmed
                          ? 'border-gray-100 bg-gray-50 opacity-30'
                          : 'border-gray-200 bg-white hover:border-pink-300 hover:bg-pink-50 active:bg-pink-100'
                    }
                  `}
                  title={`${booth.name}`}
                >
                  <span
                    className={`text-[11px] font-semibold whitespace-nowrap ${
                      isHighlighted ? 'text-pink-700' : 'text-gray-700'
                    }`}
                  >
                    {booth.id}
                  </span>
                  {label && (
                    <span
                      className={`text-[9px] leading-tight whitespace-nowrap ${
                        isHighlighted ? 'text-pink-500' : 'text-gray-400'
                      }`}
                    >
                      {label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function BoothQuery() {
  const {
    phase,
    setPhase,
    filter,
    setFilter,
    selectedHall,
    setSelectedHall,
    halls,
    groupedBooths,
    stats,
    loading,
    currentBooths,
    hallBboxes,
    mapSize,
  } = useBoothData();

  const [selectedBoothId, setSelectedBoothId] = useState<string | null>(null);
  const [mapBoothId, setMapBoothId] = useState<string | null>(null);

  const selectedBooth = selectedBoothId
    ? currentBooths.find((b) => b.id === selectedBoothId)
    : null;
  const mapBooth = mapBoothId
    ? currentBooths.find((b) => b.id === mapBoothId)
    : null;

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-lg text-gray-500">加载摊位数据中...</div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="shrink-0 border-b bg-white shadow-sm z-10">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">CP32 摊位查询</h1>
              <p className="text-sm text-gray-500">范围自动展开 · 空位红色标注 · 点击摊位查看详情</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant={phase === 'A' ? 'default' : 'outline'}
                onClick={() => setPhase('A')}
                className={phase === 'A' ? 'bg-pink-500 hover:bg-pink-600' : ''}
              >
                一期
              </Button>
              <Button
                variant={phase === 'B' ? 'default' : 'outline'}
                onClick={() => setPhase('B')}
                className={phase === 'B' ? 'bg-pink-500 hover:bg-pink-600' : ''}
              >
                二期
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open('/map_phaseA.jpg', '_blank')}
              >
                <MapPin className="h-4 w-4 mr-1" />
                一期地图
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open('/map_phaseB.jpg', '_blank')}
              >
                <MapPin className="h-4 w-4 mr-1" />
                二期地图
              </Button>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="mt-3 flex flex-col gap-2 md:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="搜索IP、社团名、摊位号..."
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="pl-10 pr-10"
              />
              {filter && (
                <button
                  onClick={() => setFilter('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  title="清空搜索"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {halls.map((hall) => (
                <Button
                  key={hall}
                  variant={selectedHall === hall ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedHall(hall)}
                  className={selectedHall === hall ? 'bg-pink-500 hover:bg-pink-600' : ''}
                >
                  {hall}
                </Button>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-600">
            <span className="flex items-center gap-1">
              <Grid3X3 className="h-4 w-4" />
              共 {stats.total.toLocaleString()} 个摊位
            </span>
            {filter && (
              <span className="flex items-center gap-1">
                <Hash className="h-4 w-4" />
                匹配 {stats.filtered.toLocaleString()} 个
              </span>
            )}
            {stats.missing > 0 && (
              <span className="flex items-center gap-1 text-red-500">
                <AlertTriangle className="h-4 w-4" />
                补全 {stats.missing.toLocaleString()} 个空位
              </span>
            )}
            <span className="flex items-center gap-1 text-gray-400">
              <MapPin className="h-4 w-4" />
              {groupedBooths.length} 个分组
            </span>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-auto">
        <div className="mx-auto max-w-7xl px-4 py-4 space-y-3">
          {groupedBooths.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <Search className="mb-4 h-12 w-12" />
              <p className="text-lg">未找到匹配的摊位</p>
              <p className="text-sm">请尝试调整筛选条件</p>
            </div>
          ) : (
            groupedBooths.map((group) => (
              <GroupCard
                key={group.key}
                group={group}
                filter={filter}
                onSelectBooth={setSelectedBoothId}
              />
            ))
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="shrink-0 border-t bg-white py-2 text-center text-xs text-gray-400">
        CP32 Comicup 32 摊位查询 · 数据来源: Bilibili
      </footer>

      {/* Detail Modal */}
      {selectedBoothId && selectedBooth && (
        <BoothDetail
          boothId={selectedBoothId}
          booths={currentBooths}
          phase={phase}
          onClose={() => setSelectedBoothId(null)}
          onShowMap={() => {
            setSelectedBoothId(null);
            setMapBoothId(selectedBoothId);
          }}
        />
      )}

      {/* Map Overlay */}
      {mapBooth && (
        <MapOverlay
          booth={mapBooth}
          phase={phase}
          hallBboxes={hallBboxes}
          mapSize={mapSize}
          onClose={() => setMapBoothId(null)}
        />
      )}
    </div>
  );
}
