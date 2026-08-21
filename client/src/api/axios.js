import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  withCredentials:true,
  // TODO (Task 5.1)
});

/**
 * TASK 7.4 (BONUS) - handle every 401 in one place instead of in 40 components.
 * Never import the store here (circular import) - register a handler instead.
 * Exclude /auth/me: a 401 there is the normal "not logged in" answer.
 */
let onUnauthorised = () => {};
export const setUnauthorisedHandler = (fn) => {
  onUnauthorised = fn;
};
 api.interceptors.response.use(
  (response)=>response,
  (error)=>{
    const status=error.response?.status;
    const url=error.comfig?.uel?? "";
    if(status===401 && !url.includes("/auth/me"))onUnauthorised();
    return Promise.reject(error);
  }
 )

export default api;
