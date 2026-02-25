import express from 'express';
import axios from 'axios';


async function getPlayers(params: { team: number; season: number }) {
    const apiKey = process.env.VITE_API_KEY;
    const apiHost = process.env.VITE_API_KEY_HOST;
    const baseUrl = process.env.VITE_API_BASE_URL;

    try {
        const response = await axios.get(`${baseUrl}players`, {
            params,
            headers: {
                'x-rapidapi-key': apiKey,
                'x-rapidapi-host': apiHost
            }
        });
        return response.data.response || [];
    } catch (error) {
        if (error instanceof Error) {
            console.error('Error fetching players:', error.message);
        } else {
            console.error('Unknown error occurred:', error);
        }
        return [];
    }
}

// Fetch players by search query (e.g., name)
async function searchPlayersByName(name: string) {
    const apiKey = process.env.VITE_API_KEY;
    const apiHost = process.env.VITE_API_KEY_HOST;
    const baseUrl = process.env.VITE_API_BASE_URL;

    try {
        const response = await axios.get(`${baseUrl}players`, {
            params: { search: name },
            headers: {
                'x-rapidapi-key': apiKey,
                'x-rapidapi-host': apiHost
            }
        });
        return response.data.response || [];
    } catch (error) {
        if (error instanceof Error) {
            console.error('Error searching players:', error.message);
        } else {
            console.error('Unknown error occurred:', error);
        }
        return [];
    }
}

export default { getPlayers, searchPlayersByName };