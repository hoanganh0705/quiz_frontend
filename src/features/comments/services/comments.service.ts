import {
  castVote,
  deleteComment as deleteCommentApi,
  editComment as editCommentApi,
  getComment as getCommentApi,
  removeVote,
  reportComment as reportCommentApi,
} from "@/lib/api/generated/hooks/comments/comments";
import {
  createComment as createCommentApi,
  listQuizComments as listQuizCommentsApi,
} from "@/lib/api/generated/hooks/quizzes/quizzes";

import type {
  CreateCommentDto,
  EditCommentDto,
  ReportCommentDto,
  VoteDto,
} from "@/lib/api/generated/schemas";

export interface ListCommentsParams {
  cursor?: string;
  limit?: number;
  parentId?: string;
}

export async function listQuizComments(
  quizId: string,
  params?: ListCommentsParams,
) {
  return listQuizCommentsApi(quizId, params);
}

export async function createComment(quizId: string, payload: CreateCommentDto) {
  return createCommentApi(quizId, payload);
}

export async function getComment(commentId: string) {
  return getCommentApi(commentId);
}

export async function editComment(commentId: string, payload: EditCommentDto) {
  return editCommentApi(commentId, payload);
}

export async function deleteComment(commentId: string) {
  return deleteCommentApi(commentId);
}

export async function voteComment(commentId: string, payload: VoteDto) {
  return castVote(commentId, payload);
}

export async function unvoteComment(commentId: string) {
  return removeVote(commentId);
}

export async function reportComment(
  commentId: string,
  payload: ReportCommentDto,
) {
  return reportCommentApi(commentId, payload);
}
