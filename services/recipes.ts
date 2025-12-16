import type { Comment, CreateRecipePayload } from '@/types';
import { apiClient } from './apiClient';

type RecipeListParams = {
  page?: number;
  limit?: number;
};

export async function fetchRecipes(params: RecipeListParams = { page: 1, limit: 10 }) {
  const { data } = await apiClient.get('/api/recipes', { params });
  return data;
}

export async function fetchRecipeById(id: string) {
  const { data } = await apiClient.get(`/api/recipes/${id}`);
  return data;
}

export async function likeRecipe(id: string) {
  const { data } = await apiClient.post(`/api/recipes/${id}/like`);
  return data;
}

export async function unlikeRecipe(id: string) {
  const { data } = await apiClient.delete(`/api/recipes/${id}/like`);
  return data;
}

type CommentPayload = {
  content: string;
  parentId?: string;
};

export async function addComment(id: string, payload: CommentPayload) {
  const { data } = await apiClient.post(`/api/recipes/${id}/comments`, payload);
  return data;
}

type FetchCommentsParams = {
  page?: number;
  limit?: number;
};

export async function fetchComments(id: string, params: FetchCommentsParams = { page: 1, limit: 10 }): Promise<Comment[]> {
  const { data } = await apiClient.get(`/api/recipes/${id}/comments`, { params });
  if (Array.isArray(data)) return data;
  return data.data || data.items || [];
}

export async function createRecipe(payload: CreateRecipePayload) {
  const { data } = await apiClient.post('/api/recipes', payload);
  return data;
}

/**
 * Get recipes owned by current user
 */
export async function getOwnerRecipes(params: RecipeListParams = { page: 1, limit: 10 }) {
  const { data } = await apiClient.get('/api/recipes/owner', { params });
  return data;
}

/**
 * Get recipes created by a specific user (public endpoint)
 * Auth is optional - if authenticated, will personalize results
 */
export async function getRecipesByUserId(userId: string, params: RecipeListParams = { page: 1, limit: 10 }) {
  const { data } = await apiClient.get(`/api/recipes/owner/${userId}`, { params });
  return data;
}

export async function likeComment(commentId: string) {
  const { data } = await apiClient.post(`/api/comments/${commentId}/like`);
  return data;
}

export async function unlikeComment(commentId: string) {
  const { data } = await apiClient.delete(`/api/comments/${commentId}/like`);
  return data;
}