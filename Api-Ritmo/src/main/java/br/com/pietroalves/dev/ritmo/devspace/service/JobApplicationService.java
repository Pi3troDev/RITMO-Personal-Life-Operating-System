package br.com.pietroalves.dev.ritmo.devspace.service;

import br.com.pietroalves.dev.ritmo.common.ConflictException;
import br.com.pietroalves.dev.ritmo.common.ResourceNotFoundException;
import br.com.pietroalves.dev.ritmo.devspace.dto.JobRequest;
import br.com.pietroalves.dev.ritmo.devspace.dto.JobResponse;
import br.com.pietroalves.dev.ritmo.devspace.model.DevDates;
import br.com.pietroalves.dev.ritmo.devspace.model.JobApplication;
import br.com.pietroalves.dev.ritmo.devspace.repository.JobApplicationRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** O quadro de vagas, sempre filtrado pelo dono. */
@Service
public class JobApplicationService {

    static final int MAX_PER_USER = 300;

    private final JobApplicationRepository jobs;

    public JobApplicationService(JobApplicationRepository jobs) {
        this.jobs = jobs;
    }

    @Transactional(readOnly = true)
    public List<JobResponse> list(UUID userId) {
        return jobs.findByUserIdOrderByCreatedAtDescIdDesc(userId).stream().map(JobResponse::from).toList();
    }

    @Transactional
    public JobResponse create(UUID userId, JobRequest request) {
        if (jobs.countByUserId(userId) >= MAX_PER_USER) {
            throw new ConflictException("Limite de " + MAX_PER_USER + " vagas. Exclua uma para criar outra.");
        }
        DevDates.requireReasonable(request.appliedOn());
        JobApplication job = new JobApplication(userId);
        job.change(request);
        return JobResponse.from(jobs.saveAndFlush(job));
    }

    @Transactional
    public JobResponse update(UUID userId, UUID jobId, JobRequest request) {
        JobApplication job = require(userId, jobId);
        DevDates.requireReasonable(request.appliedOn());
        job.change(request);
        jobs.flush(); // para a resposta já levar a nova data de atualização
        return JobResponse.from(job);
    }

    @Transactional
    public void delete(UUID userId, UUID jobId) {
        jobs.delete(require(userId, jobId));
    }

    private JobApplication require(UUID userId, UUID jobId) {
        return jobs.findByIdAndUserId(jobId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Vaga não encontrada."));
    }
}
