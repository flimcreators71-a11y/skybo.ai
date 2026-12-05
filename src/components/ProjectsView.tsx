import { FormEvent, useState } from 'react';
import { Folder, FolderOpen, Plus, Trash, X } from '@phosphor-icons/react';
import { SkyboProject } from '../types/skybo';

interface ProjectsViewProps {
  projects: SkyboProject[];
  onCreateProject: (data: { name: string; description: string; instructions: string }) => void;
  onDeleteProject: (projectId: string) => void;
  onOpenProjectChat: (project: SkyboProject) => void;
  onTriggerHaptic: () => void;
}

export function ProjectsView({
  projects,
  onCreateProject,
  onDeleteProject,
  onOpenProjectChat,
  onTriggerHaptic,
}: ProjectsViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Enter a project name to continue.');
      return;
    }
    onTriggerHaptic();
    onCreateProject({
      name: name.trim(),
      description: description.trim(),
      instructions: instructions.trim(),
    });
    setName('');
    setDescription('');
    setInstructions('');
    setError(null);
    setModalOpen(false);
  };

  return (
    <div className="flex flex-col h-full w-full max-w-[960px] mx-auto px-4 md:px-6 pt-4 pb-24 overflow-y-auto skybo-scroll">
      <div className="flex items-center justify-between gap-4 mb-6">
        <h1 className="heading-3 text-[var(--skybo-text)]">Projects</h1>
        <button
          type="button"
          onClick={() => {
            onTriggerHaptic();
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--skybo-accent-bg)] text-[var(--skybo-accent-text)] button-sm hover:opacity-90 cursor-pointer"
        >
          <Plus size={16} weight="bold" />
          <span>New project</span>
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-20 px-4">
          <div className="w-14 h-14 rounded-2xl bg-[var(--skybo-panel)] border border-[var(--skybo-border)] flex items-center justify-center mb-4">
            <FolderOpen size={28} className="text-[var(--skybo-muted)]" />
          </div>
          <p className="body-3 text-[var(--skybo-muted)] max-w-[360px]">
            Create a project to organize chats with Skybo around a topic or set of instructions.
          </p>
          <button
            type="button"
            onClick={() => {
              onTriggerHaptic();
              setModalOpen(true);
            }}
            className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--skybo-accent-bg)] text-[var(--skybo-accent-text)] button-sm hover:opacity-90 cursor-pointer"
          >
            <Plus size={16} weight="bold" />
            <span>New project</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((project) => (
            <article
              key={project.id}
              className="bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Folder size={20} className="text-[var(--skybo-text)] shrink-0" />
                    <h2 className="title-2 text-[var(--skybo-text)] truncate">{project.name}</h2>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete project ${project.name}`}
                    onClick={() => onDeleteProject(project.id)}
                    className="p-1.5 rounded-lg text-[var(--skybo-muted)] hover:text-[var(--skybo-text)] hover:bg-[var(--skybo-card)] cursor-pointer shrink-0"
                  >
                    <Trash size={16} />
                  </button>
                </div>
                {project.description && (
                  <p className="body-6 text-[var(--skybo-muted)] mt-2 line-clamp-2">
                    {project.description}
                  </p>
                )}
                {project.instructions && (
                  <p className="caption-5 text-[var(--skybo-muted)] mt-2 line-clamp-2">
                    Instructions: {project.instructions}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--skybo-border)]">
                <span className="caption-5 text-[var(--skybo-muted)] tabular-nums">
                  Updated {new Date(project.updatedAt).toLocaleDateString()}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onTriggerHaptic();
                    onOpenProjectChat(project);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[var(--skybo-card)] border border-[var(--skybo-border)] text-[var(--skybo-text)] button-xsm hover:bg-[var(--skybo-elevated)] cursor-pointer"
                >
                  Open chat
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create project modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-project-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] bg-[var(--skybo-panel)] border border-[var(--skybo-border)] rounded-2xl p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="new-project-title" className="heading-5 text-[var(--skybo-text)]">
                New project
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-[var(--skybo-muted)] hover:text-[var(--skybo-text)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[var(--skybo-muted)]">Project name</span>
              <input
                type="text"
                value={name}
                maxLength={80}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g. Portfolio Website or Study Notes"
                className="px-3 py-2.5 rounded-xl bg-[var(--skybo-bg)] border border-[var(--skybo-border)] text-[var(--skybo-text)] body-6 focus:outline-none focus:border-[var(--skybo-text)]"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[var(--skybo-muted)]">Description</span>
              <input
                type="text"
                value={description}
                maxLength={160}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What is this project about?"
                className="px-3 py-2.5 rounded-xl bg-[var(--skybo-bg)] border border-[var(--skybo-border)] text-[var(--skybo-text)] body-6 focus:outline-none focus:border-[var(--skybo-text)]"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="caption-4 text-[var(--skybo-muted)]">Project instructions</span>
              <textarea
                rows={3}
                value={instructions}
                maxLength={1200}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Shared rules or context Skybo should follow in every chat inside this project."
                className="px-3 py-2.5 rounded-xl bg-[var(--skybo-bg)] border border-[var(--skybo-border)] text-[var(--skybo-text)] body-6 resize-none focus:outline-none focus:border-[var(--skybo-text)]"
              />
            </label>

            {error && <p className="caption-4 text-[var(--skybo-text)]">{error}</p>}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[var(--skybo-card)] text-[var(--skybo-text)] button-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[var(--skybo-accent-bg)] text-[var(--skybo-accent-text)] button-sm cursor-pointer"
              >
                Create project
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
