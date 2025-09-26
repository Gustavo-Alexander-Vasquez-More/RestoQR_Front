import React, { createContext, useContext } from "react";
import axios from "axios";

const API_URL = "http://localhost:8080/"; // Replace with your API base URL

const apiInstance = axios.create({
	baseURL: API_URL,
});

export const ApiContext = createContext(apiInstance);

export const ApiProvider = ({ children }) => (
	<ApiContext.Provider value={apiInstance}>
		{children}
	</ApiContext.Provider>
);

export const useApi = () => useContext(ApiContext);