import axios from "axios";

const api = axios.create({
    baseURL: "http://127.0.0.1:8000",
});

export const taskApi = {
    list: () => api.get("/tasks/"),
    get: (id) => api.get(`/tasks/${id}`),
    create: (task) => api.post("/tasks/", task),
    update: (id, task) => api.patch(`/tasks/${id}`, task),
    remove: (id) => api.delete(`/tasks/${id}`),
    move: (id, dates) => api.patch(`/tasks/${id}/move`, dates),
    resize: (id, dates) => api.patch(`/tasks/${id}/resize`, dates),
    progress: (id, value) => api.patch(`/tasks/${id}/progress`, { progress: value }),
    addDependency: (id, dependsOn) => api.post(`/tasks/${id}/dependency`, { depends_on: dependsOn }),
    removeDependency: (id, dependencyId) => api.delete(`/tasks/${id}/dependency/${dependencyId}`),
};

export const groupApi = {
    list: () => api.get("/groups/"),
    create: (group) => api.post("/groups/", group),
    update: (id, group) => api.patch(`/groups/${id}`, group),
    remove: (id) => api.delete(`/groups/${id}`),
};

export default api;
