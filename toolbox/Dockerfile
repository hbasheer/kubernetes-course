FROM debian:bookworm-slim

ARG KUBECTL_VERSION=v1.37.3
ARG KIND_VERSION=v0.33.0
ARG HELM_VERSION=v4.3.2
ARG YQ_VERSION=v4.54.3
ARG DOCKER_VERSION=29.10.1
ARG BUILDX_VERSION=v0.39.1

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates curl jq vim nano less bash-completion openssl dnsutils iproute2 iputils-ping \
        procps ipcalc git sudo tree busybox netbase \
    && rm -rf /var/lib/apt/lists/*

RUN curl -fsSL -o /usr/local/bin/kubectl "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/amd64/kubectl" \
    && curl -fsSL -o /usr/local/bin/kind "https://github.com/kubernetes-sigs/kind/releases/download/${KIND_VERSION}/kind-linux-amd64" \
    && curl -fsSL -o /usr/local/bin/yq "https://github.com/mikefarah/yq/releases/download/${YQ_VERSION}/yq_linux_amd64" \
    && curl -fsSL "https://get.helm.sh/helm-${HELM_VERSION}-linux-amd64.tar.gz" | tar -xz -C /usr/local/bin --strip-components=1 linux-amd64/helm \
    && curl -fsSL "https://download.docker.com/linux/static/stable/x86_64/docker-${DOCKER_VERSION}.tgz" | tar -xz -C /usr/local/bin --strip-components=1 docker/docker \
    && mkdir -p /usr/local/lib/docker/cli-plugins \
    && curl -fsSL -o /usr/local/lib/docker/cli-plugins/docker-buildx "https://github.com/docker/buildx/releases/download/${BUILDX_VERSION}/buildx-${BUILDX_VERSION}.linux-amd64" \
    && chmod +x /usr/local/bin/kubectl /usr/local/bin/kind /usr/local/bin/yq /usr/local/lib/docker/cli-plugins/docker-buildx

RUN kubectl completion bash > /etc/bash_completion.d/kubectl \
    && echo 'source /etc/bash_completion' >> /root/.bashrc \
    && echo 'alias k=kubectl' >> /root/.bashrc \
    && echo 'complete -o default -F __start_kubectl k' >> /root/.bashrc

COPY kubernetes-course-shell.sh /etc/profile.d/kubernetes-course-shell.sh
COPY course-pull /usr/local/bin/course-pull
RUN echo 'source /etc/profile.d/kubernetes-course-shell.sh' >> /root/.bashrc

WORKDIR /work
CMD ["bash"]
