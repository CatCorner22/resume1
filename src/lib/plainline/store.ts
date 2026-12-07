import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { buildPacket } from "./engine.ts";
import { PRACTICE } from "./sample.ts";
import { scrub } from "./text.ts";
import { applyIncoming, blankJob, type TrackedJob } from "./tracker.ts";
import type { Education, Inputs, Job, Profile, Role, ViewId } from "./types.ts";

export function inputStamp(input: Inputs, rejected: string[]): string {
  return JSON.stringify({ input, rejected: [...rejected].sort() });
}

const opening = buildPacket(PRACTICE, new Set());

type DeskState = Inputs & {
  rejected: string[];
  view: ViewId;
  resumeText: string;
  letterText: string;
  builtStamp: string;
  applications: TrackedJob[];
  setView: (view: ViewId) => void;
  setJob: (patch: Partial<Job>) => void;
  setProfile: (patch: Partial<Profile>) => void;
  setCareerChange: (value: boolean) => void;
  setBridge: (value: string) => void;
  setResumeText: (value: string) => void;
  setLetterText: (value: string) => void;
  updateRole: (id: string, patch: Partial<Role>) => void;
  addRole: () => void;
  removeRole: (id: string) => void;
  updateEducation: (id: string, patch: Partial<Education>) => void;
  addEducation: () => void;
  removeEducation: (id: string) => void;
  toggleRejected: (id: string) => void;
  build: () => void;
  scrubDrafts: () => void;
  loadPractice: () => void;
  applyTracker: (incoming: TrackedJob[], mode: "merge" | "replace") => { added: number; updated: number };
  updateApplication: (id: string, patch: Partial<TrackedJob>) => void;
  removeApplication: (id: string) => void;
  trackCurrent: () => void;
  attachDrafts: (id: string) => void;
};

function freshId(): string {
  return crypto.randomUUID();
}

export const useDesk = create<DeskState>()(
  persist(
    (set, get) => ({
      ...PRACTICE,
      rejected: [],
      view: "review",
      resumeText: opening.resume,
      letterText: opening.letter,
      builtStamp: inputStamp(PRACTICE, []),
      applications: [],
      setView: (view) => set({ view }),
      setJob: (patch) => set({ job: { ...get().job, ...patch } }),
      setProfile: (patch) => set({ profile: { ...get().profile, ...patch } }),
      setCareerChange: (value) => set({ careerChange: value }),
      setBridge: (value) => set({ bridge: value }),
      setResumeText: (value) => set({ resumeText: value }),
      setLetterText: (value) => set({ letterText: value }),
      updateRole: (id, patch) =>
        set({
          profile: {
            ...get().profile,
            roles: get().profile.roles.map((role) => (role.id === id ? { ...role, ...patch } : role)),
          },
        }),
      addRole: () =>
        set({
          profile: {
            ...get().profile,
            roles: [
              ...get().profile.roles,
              { id: freshId(), title: "", org: "", dates: "", bullets: "" },
            ],
          },
        }),
      removeRole: (id) =>
        set({
          profile: {
            ...get().profile,
            roles: get().profile.roles.filter((role) => role.id !== id),
          },
        }),
      updateEducation: (id, patch) =>
        set({
          profile: {
            ...get().profile,
            education: get().profile.education.map((item) =>
              item.id === id ? { ...item, ...patch } : item,
            ),
          },
        }),
      addEducation: () =>
        set({
          profile: {
            ...get().profile,
            education: [
              ...get().profile.education,
              { id: freshId(), credential: "", school: "", year: "" },
            ],
          },
        }),
      removeEducation: (id) =>
        set({
          profile: {
            ...get().profile,
            education: get().profile.education.filter((item) => item.id !== id),
          },
        }),
      toggleRejected: (id) => {
        const rejected = get().rejected.includes(id)
          ? get().rejected.filter((item) => item !== id)
          : [...get().rejected, id];
        set({ rejected });
      },
      build: () => {
        const state = get();
        const input: Inputs = {
          profile: state.profile,
          job: state.job,
          careerChange: state.careerChange,
          bridge: state.bridge,
        };
        const packet = buildPacket(input, new Set(state.rejected));
        set({
          resumeText: packet.resume,
          letterText: packet.letter,
          builtStamp: inputStamp(input, state.rejected),
        });
      },
      scrubDrafts: () =>
        set({
          resumeText: scrub(get().resumeText),
          letterText: scrub(get().letterText),
        }),
      loadPractice: () => {
        const packet = buildPacket(PRACTICE, new Set());
        set({
          ...PRACTICE,
          rejected: [],
          view: "review",
          resumeText: packet.resume,
          letterText: packet.letter,
          builtStamp: inputStamp(PRACTICE, []),
        });
      },
      applyTracker: (incoming, mode) => {
        const result = applyIncoming(get().applications, incoming, mode);
        set({ applications: result.jobs });
        return { added: result.added, updated: result.updated };
      },
      updateApplication: (id, patch) =>
        set({
          applications: get().applications.map((job) =>
            job.id === id ? { ...job, ...patch, id, updatedAt: new Date().toISOString() } : job,
          ),
        }),
      removeApplication: (id) =>
        set({ applications: get().applications.filter((job) => job.id !== id) }),
      trackCurrent: () => {
        const state = get();
        const row = blankJob({
          company: state.job.company.trim(),
          title: state.job.title.trim(),
          posting: state.job.posting.trim(),
          status: "Researching",
          statusProvided: false,
        });
        if (!row.company && !row.title) return;
        const result = applyIncoming(state.applications, [row], "merge");
        set({ applications: result.jobs });
      },
      attachDrafts: (id) => {
        const state = get();
        const input: Inputs = {
          profile: state.profile,
          job: state.job,
          careerChange: state.careerChange,
          bridge: state.bridge,
        };
        const packet = buildPacket(input, new Set(state.rejected));
        const stamp = new Date().toISOString().slice(0, 10);
        set({
          applications: state.applications.map((job) =>
            job.id === id
              ? {
                  ...job,
                  resumeText: state.resumeText,
                  letterText: state.letterText,
                  matchScore: packet.score,
                  materials: job.materials.trim() || `Plainline ${stamp}`,
                  updatedAt: new Date().toISOString(),
                }
              : job,
          ),
        });
      },
    }),
    {
      name: "plainline.v1",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        profile: state.profile,
        job: state.job,
        careerChange: state.careerChange,
        bridge: state.bridge,
        rejected: state.rejected,
        view: state.view,
        resumeText: state.resumeText,
        letterText: state.letterText,
        builtStamp: state.builtStamp,
        applications: state.applications,
      }),
    },
  ),
);

export function currentInputs(state: DeskState): Inputs {
  return {
    profile: state.profile,
    job: state.job,
    careerChange: state.careerChange,
    bridge: state.bridge,
  };
}
