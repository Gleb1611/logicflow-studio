import React, { useRef } from 'react';
import {
  BookOpen,
  Cpu,
  Download,
  FileText,
  FolderOpen,
  Image,
  Moon,
  Pause,
  Play,
  Printer,
  Redo2,
  RotateCcw,
  Save,
  SkipForward,
  Sun,
  Table2,
  Trash2,
  Undo2,
  Upload,
  Zap,
} from 'lucide-react';

export interface TopToolbarProps {
  projectName: string;
  onChangeProjectName: (name: string) => void;
  clockRunning: boolean;
  onToggleClockRunning: () => void;
  onStepClock: () => void;
  onResetState: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClearCanvas: () => void;
  onOpenTruthTable: () => void;
  onOpenCreateIC: () => void;
  onOpenProjects: () => void;
  onQuickSave: () => void;
  /* Светлая/тёмная тема: текущее значение и переключение */
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => void;
  /* Экспорт для отчёта (требование научрука: картинки + Word) */
  onExportPng: () => void;
  onExportSvg: () => void;
  onExportWord: () => void;
  /* Экспорт листа по шаблону (А3, PNG/JPEG/WebP/Visio) */
  onOpenExportSheet: () => void;
  /* Справочник по элементам (принцип + таблица + YouTube) */
  onOpenHelp: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  projectName,
  onChangeProjectName,
  clockRunning,
  onToggleClockRunning,
  onStepClock,
  onResetState,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClearCanvas,
  onOpenTruthTable,
  onOpenCreateIC,
  onOpenProjects,
  onQuickSave,
  theme,
  onToggleTheme,
  onExportJson,
  onImportJsonFile,
  onExportPng,
  onExportSvg,
  onExportWord,
  onOpenExportSheet,
  onOpenHelp,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    /* Подписи кнопок скрываются ступенями при сужении экрана (tb-label-*
       в styles.css): остаётся иконка, название — во всплывающей подсказке. */
    <header className="top-toolbar">
      {/* Brand & Project Title */}
      <div className="toolbar-brand-group">
        <div className="brand-logo" title="LogicFlow Studio">
          <Zap size={18} />
        </div>
        <div className="project-title-wrap">
          <input
            type="text"
            className="project-title-input"
            value={projectName}
            onChange={(e) => onChangeProjectName(e.target.value)}
            placeholder="Название схемы..."
          />
          <span className="brand-subtitle">LogicFlow Studio</span>
        </div>
      </div>

      {/* Simulation Transport Controls */}
      <div className="toolbar-group sim-controls">
        <button
          type="button"
          className={`tb-btn ${clockRunning ? 'active-sim' : ''}`}
          onClick={onToggleClockRunning}
          title={
            clockRunning
              ? 'Приостановить тактовый генератор Clock'
              : 'Запустить тактовый генератор Clock'
          }
        >
          {clockRunning ? <Pause size={15} /> : <Play size={15} />}
          <span>{clockRunning ? 'Такты: ВКЛ' : 'Пауза'}</span>
        </button>
        <button
          type="button"
          className="tb-btn"
          onClick={onStepClock}
          title="Выполнить один тактовый импульс (0 → 1 → 0)"
        >
          <SkipForward size={15} />
          <span className="tb-label tb-label-sm">Шаг</span>
        </button>
        <button
          type="button"
          className="tb-btn icon-only"
          onClick={onResetState}
          title="Сбросить состояние триггеров и переключателей в 0"
        >
          <RotateCcw size={15} />
        </button>
      </div>

      {/* History Controls */}
      <div className="toolbar-group">
        <button
          type="button"
          className="tb-btn icon-only"
          disabled={!canUndo}
          onClick={onUndo}
          title="Отменить (Ctrl+Z)"
        >
          <Undo2 size={15} />
        </button>
        <button
          type="button"
          className="tb-btn icon-only"
          disabled={!canRedo}
          onClick={onRedo}
          title="Повторить (Ctrl+Y)"
        >
          <Redo2 size={15} />
        </button>
        <button
          type="button"
          className="tb-btn icon-only danger-hover"
          onClick={onClearCanvas}
          title="Очистить холст"
        >
          <Trash2 size={15} />
        </button>
      </div>

      {/* Analysis & Subcircuit IC Tools */}
      <div className="toolbar-group highlight-tools">
        <button
          type="button"
          className="tb-btn"
          onClick={onOpenHelp}
          title="Справочник: принцип работы, таблица истинности и видео по каждому элементу"
        >
          <BookOpen size={15} />
          <span className="tb-label tb-label-sm">Справочник</span>
        </button>
        <button
          type="button"
          className="tb-btn accent-cyan"
          onClick={onOpenTruthTable}
          title="Построить таблицу истинности, СДНФ/СКНФ и минимизировать булеву функцию"
        >
          <Table2 size={15} />
          <span className="tb-label tb-label-sm">Таблица истинности</span>
        </button>
        <button
          type="button"
          className="tb-btn accent-violet"
          onClick={onOpenCreateIC}
          title="Создать собственную микросхему (IC) из текущей схемы"
        >
          <Cpu size={15} />
          <span className="tb-label tb-label-sm">Создать IC</span>
        </button>
      </div>

      {/* Export for report (PNG / SVG / Word) */}
      <div className="toolbar-group report-export">
        <button
          type="button"
          className="tb-btn icon-only"
          onClick={onExportPng}
          title="Скачать чертёж схемы как PNG-картинку (для вставки в отчёт)"
        >
          <Image size={15} />
        </button>
        <button
          type="button"
          className="tb-btn icon-only"
          onClick={onExportSvg}
          title="Скачать чертёж как векторный SVG (не теряет качество при печати)"
        >
          <Download size={15} />
        </button>
        <button
          type="button"
          className="tb-btn accent-amber"
          onClick={onOpenExportSheet}
          title="Экспорт листа А3 по шаблону (свои шаблоны): PNG, JPEG, WebP, Visio, SVG"
        >
          <Printer size={15} />
          <span className="tb-label tb-label-md">Лист А3</span>
        </button>
        <button
          type="button"
          className="tb-btn accent-amber"
          onClick={onExportWord}
          title="Скачать готовый Word-отчёт (.docx): схема, перечень элементов, таблица истинности, формулы"
        >
          <FileText size={15} />
          <span className="tb-label tb-label-sm">Отчёт Word</span>
        </button>
      </div>

      {/* Project & JSON File Controls */}
      <div className="toolbar-group">
        <button
          type="button"
          className="tb-btn"
          onClick={onOpenProjects}
          title="Открыть галерею готовых примеров и сохранённые проекты"
        >
          <FolderOpen size={15} />
          <span className="tb-label tb-label-md">Примеры и схемы</span>
        </button>
        <button
          type="button"
          className="tb-btn"
          onClick={onQuickSave}
          title="Сохранить проект в память браузера (localStorage)"
        >
          <Save size={15} />
          <span>Сохранить проект</span>
        </button>
        <button
          type="button"
          className="tb-btn"
          onClick={onExportJson}
          title="Сохранить схему и пользовательские микросхемы в файл .logic.json"
        >
          <Download size={15} />
          <span className="tb-label tb-label-md">Сохранить в файл</span>
        </button>
        <button
          type="button"
          className="tb-btn"
          onClick={() => fileInputRef.current?.click()}
          title="Загрузить проект из .logic.json (вместе с его микросхемами)"
        >
          <Upload size={15} />
          <span className="tb-label tb-label-md">Загрузить проект</span>
        </button>
        <button
          type="button"
          className="tb-btn icon-only"
          onClick={onToggleTheme}
          title={
            theme === 'dark'
              ? 'Включить светлую тему'
              : 'Включить тёмную тему'
          }
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onImportJsonFile(file);
              e.target.value = '';
            }
          }}
        />
      </div>
    </header>
  );
};
