'use strict';

import { Database } from 'sqlite3';
import { Request, Response } from 'express';

export const getAllMovies = (db: Database, req: Request, res: Response): void => {
  const { page = 1, pageSize = 50 } = req.query;
  const offset: number = (Number(page) - 1) * Number(pageSize);
  const query = `SELECT * FROM movies LIMIT ${pageSize} OFFSET ${offset};`;

  db.all(query, [], (err: Error | null, rows: any[]) => {
    if (err) {
      res.status(500).send(JSON.stringify(err));
      return; // Ensure to return after sending a response
    }

    console.log(rows);
    if (rows.length === 0) {
      res.status(404).send('No movies found'); // Send a response for 404
      return; // Ensure to return after sending a response
    }

    rows = rows.map(mapMovieRow)

    res.send(rows);
  });
};

export const getAllMoviesByYear = (db: Database, req: Request, res: Response): void => {
  const { page = 1, pageSize = 50 } = req.query;
  const offset: number = (Number(page) - 1) * Number(pageSize);
  const query = `SELECT * FROM movies WHERE strftime('%Y', releaseDate) = ? LIMIT ${pageSize} OFFSET ${offset};`;

  db.all(query, [req.query.year], (err: Error | null, rows: any[]) => {
    if (err) {
      res.status(500).send(JSON.stringify(err));
      return; // Ensure to return after sending a response
    }

    if (rows.length === 0) {
      res.status(404).send('No movies found'); // Send a response for 404
      return; // Ensure to return after sending a response
    }

    rows = rows.map(mapMovieRow)

    res.send(rows);
  });
};

export const getAllMoviesByGenre = (db: Database, req: Request, res: Response): void => {
  const { page = 1, pageSize = 50 } = req.query;
  const offset: number = (Number(page) - 1) * Number(pageSize);
  const query = `SELECT * FROM movies, json_each(movies.genres) WHERE json_each.value ->> 'name' = ? LIMIT ${pageSize} OFFSET ${offset};`;

  db.all(query, [req.query.genre], (err: Error | null, rows: any[]) => {
    if (err) {
      res.status(500).send(JSON.stringify(err));
      return; // Ensure to return after sending a response
    }

    console.log(rows);
    if (rows.length === 0) {
      res.status(404).send('No movies found'); // Send a response for 404
      return; // Ensure to return after sending a response
    }

    rows = rows.map(mapMovieRow)

    res.send(rows);
  });
};

export const getMovie = (db: Database, ratingsDB: Database, req: Request, res: Response): void => {
  const query = 'SELECT * FROM movies WHERE movieId = ?';

  db.all(query, [req.params.movieId], async (err: Error | null, rows: any[]) => {
    if (err) {
      res.status(500).send(JSON.stringify(err));
      return; // Ensure to return after sending a response
    }

    if (rows.length === 0) {
      res.status(404).send('Movie not found'); // Send a response for 404
      return; // Ensure to return after sending a response
    }

    const averageRating = await calCulateAvgRating(ratingsDB, Number(req.params.movieId));
    rows = rows.map(ele => {
      let {movieId, imdbId, title, overview, releaseDate, runtime, budget, genres, language, productionCompanies} = ele;
      const budgetInDollars = typeof budget === 'number' ? budget / 100 : null;
      return {movieId, imdbId, title, overview, releaseDate, runtime, budget: budgetInDollars, genres, language, productionCompanies, averageRating}
    })
    res.send(rows);
  });
};

const calCulateAvgRating = async (ratingsDB:Database, movieId: Number) => {
  const ratings = await getRating(ratingsDB, movieId);
    const totalRatings = ratings ? ratings.length : 0;
    const sumRatings = ratings ? ratings.reduce((sum, r) => sum + r.rating, 0) : 0;
    return Number((sumRatings / totalRatings).toFixed(2));
}

const getRating = (db: Database, movieId: Number): Promise<any[] | null> => {
  return new Promise((resolve, reject) => {
    const query = 'SELECT * FROM ratings WHERE movieId = ?';

    db.all(query, [movieId], (err: Error | null, rows: any[]) => {
      if (err) {
        return resolve(null); 
      }

      if (rows.length === 0) {
        return resolve(null);
      }

      return resolve(rows);
    });
  });
};

const mapMovieRow = (row: any) => {
  let {movieId, imdbId, title, releaseDate, budget, genres} = row;
  const budgetInDollars = typeof budget === 'number' ? budget / 100 : null;
  return {movieId, imdbId, title, releaseDate, budget: budgetInDollars, genres}
}